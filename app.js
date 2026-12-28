import { characterEntries, customBuildToDisplay } from './shared/catalog.js';
import { initAdmin } from './admin.js';

const state = {
  data: null,
  itemAssets: null,
  unitAssets: null,
  unitProfiles: null,
  unitCosts: null,
  teamAssets: null,
  characterIndex: 0,
  buildIndex: 0,
  skinIndex: 0,
  teamFilter: '',
  customBuilds: [],
  ready: false,
};

const elements = {
  loading: document.querySelector("#loadingState"),
  error: document.querySelector("#errorState"),
  content: document.querySelector("#appContent"),
  search: document.querySelector("#characterSearch"),
  list: document.querySelector("#characterList"),
  resultCount: document.querySelector("#resultCount"),
  characterSelect: document.querySelector("#characterSelect"),
  themeToggle: document.querySelector("#themeToggle"),
  themeIcon: document.querySelector("#themeIcon"),
  themeLabel: document.querySelector("#themeLabel"),
  name: document.querySelector("#characterName"),
  image: document.querySelector("#characterImage"),
  skinSelector: document.querySelector("#skinSelector"),
  teamBadge: document.querySelector("#teamBadge"),
  teamIcon: document.querySelector("#teamIcon"),
  noTeamIcon: document.querySelector("#noTeamIcon"),
  teamTooltip: document.querySelector("#teamTooltip"),
  classIcon: document.querySelector("#classIcon"),
  className: document.querySelector("#className"),
  unitCost: document.querySelector("#unitCost"),
  costIcon: document.querySelector("#costIcon"),
  costAmount: document.querySelector("#costAmount"),
  perkList: document.querySelector("#perkList"),
  unitTagline: document.querySelector("#unitTagline"),
  unitSummary: document.querySelector("#unitSummary"),
  buildSelect: document.querySelector("#buildSelect"),
  buildTier: document.querySelector("#buildTier"),
  source: document.querySelector("#characterSource"),
  observation: document.querySelector("#observationText"),
  criterion: document.querySelector("#criterionText"),
  scope: document.querySelector("#scopeText"),
  previous: document.querySelector("#previousCharacter"),
  next: document.querySelector("#nextCharacter"),
  copyLink: document.querySelector("#copyLink"),
  toast: document.querySelector("#toast"),
  sources: document.querySelector("#generalSources"),
  teamFilter: document.querySelector('#teamFilter'),
  teamFilterOptions: document.querySelector('#teamFilterOptions'),
  teamFilterIcon: document.querySelector('#teamFilterIcon'),
  teamFilterName: document.querySelector('#teamFilterName'),
};

function getBuilds(character) {
  return [...character.builds, ...state.customBuilds.filter(build => build.character === character.name).map(customBuildToDisplay)];
}

function getEntries(query = elements.search.value) {
  return characterEntries(state.data.characters, state.unitAssets, state.teamAssets, state.teamFilter, query);
}

function normalize(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en-US")
    .trim();
}

function getRequestedState() {
  const params = new URLSearchParams(window.location.search);
  return {
    character: params.get("character") ?? params.get("personagem"),
    set: params.get("set"),
    skin: params.get("skin"),
    build: params.get('build'),
    team: params.get('team'),
  };
}

function getCharacterSkins(character) {
  return state.unitAssets?.[character.name]?.skins ?? [{
    name: character.name,
    image: character.image,
    primary: true,
  }];
}

function updateUrl() {
  const character = state.data.characters[state.characterIndex];
  const build = getBuilds(character)[state.buildIndex];
  const params = new URLSearchParams();
  params.set("character", character.name);
  params.set("set", build.set);
  if (build.id) params.set('build', build.id);
  if (state.teamFilter) params.set('team', state.teamFilter);
  const skin = getCharacterSkins(character)[state.skinIndex];
  if (skin && !skin.primary) params.set("skin", skin.name);
  window.history.replaceState({}, "", `${window.location.pathname}?${params.toString()}`);
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => elements.toast.classList.remove("visible"), 2200);
}

function applyTheme(theme, persist = true) {
  const activeTheme = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = activeTheme;
  const targetTheme = activeTheme === "dark" ? "light" : "dark";
  elements.themeIcon.textContent = activeTheme === "dark" ? "☀" : "☾";
  elements.themeLabel.textContent = `${targetTheme[0].toUpperCase()}${targetTheme.slice(1)} mode`;
  elements.themeToggle.setAttribute("aria-label", `Switch to ${targetTheme} mode`);
  elements.themeToggle.setAttribute("aria-pressed", String(activeTheme === "light"));
  if (persist) {
    try { localStorage.setItem("dead-ahead-theme", activeTheme); } catch {}
  }
}

function getShortPerkDescription(info) {
  const firstSentence = String(info ?? "").match(/^.*?[.!?](?:\s|$)/)?.[0]?.trim();
  return firstSentence || info || "Innate unit advantage.";
}

function hidePerkTooltips() {
  document.querySelectorAll('.perk-tooltip.visible').forEach((tooltip) => tooltip.classList.remove('visible'));
}

function showPerkTooltip(button, tooltip) {
  hidePerkTooltips();
  const anchor = button.getBoundingClientRect();
  const bounds = tooltip.getBoundingClientRect();
  const margin = 14;
  const left = Math.max(margin, Math.min(anchor.left + (anchor.width - bounds.width) / 2, window.innerWidth - bounds.width - margin));
  const above = anchor.top - bounds.height - 11;
  const top = above >= margin ? above : Math.min(anchor.bottom + 11, window.innerHeight - bounds.height - margin);
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${Math.max(margin, top)}px`;
  tooltip.classList.add('visible');
}

function hideTeamTooltip() {
  clearTimeout(showTeamTooltip.hideTimer);
  elements.teamTooltip.hidden = true;
}

function showTeamTooltip() {
  clearTimeout(showTeamTooltip.hideTimer);
  const tooltip = elements.teamTooltip;
  tooltip.hidden = false;
  const anchor = elements.teamBadge.getBoundingClientRect();
  const bounds = tooltip.getBoundingClientRect();
  const margin = 14;
  const left = Math.max(margin, Math.min(anchor.left, window.innerWidth - bounds.width - margin));
  const above = anchor.top - bounds.height - 12;
  const below = anchor.bottom + 12;
  const top = above >= margin ? above : Math.min(below, window.innerHeight - bounds.height - margin);
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${Math.max(margin, top)}px`;
}

function scheduleTeamTooltipHide() {
  showTeamTooltip.hideTimer = setTimeout(hideTeamTooltip, 120);
}

function renderTeam(character, skin) {
  hideTeamTooltip();
  const teamKey = state.teamAssets.units[character.name]?.[skin.name];
  const team = teamKey ? state.teamAssets.teams[teamKey] : null;
  elements.teamIcon.hidden = !team;
  elements.noTeamIcon.hidden = Boolean(team);
  elements.teamBadge.setAttribute("aria-label", team ? `${team.name} team powers` : "No team affiliation");
  elements.teamTooltip.replaceChildren();
  const heading = document.createElement("strong");
  heading.className = "team-tooltip-title";
  heading.textContent = team ? team.name : "No team";
  elements.teamTooltip.append(heading);
  if (!team) {
    const message = document.createElement("p");
    message.textContent = "This skin does not belong to a Team and does not activate Team powers.";
    elements.teamTooltip.append(message);
    return;
  }
  elements.teamIcon.src = team.image;
  elements.teamIcon.alt = `${team.name} emblem`;
  const bonuses = document.createElement("dl");
  for (const tier of [2, 3, 5]) {
    const row = document.createElement("div");
    const label = document.createElement("dt");
    const description = document.createElement("dd");
    label.textContent = `${tier} units`;
    description.textContent = team.bonuses[tier];
    row.append(label, description);
    bonuses.append(row);
  }
  elements.teamTooltip.append(bonuses);
}

function buildCharacterControls() {
  const mobilePicker = document.querySelector('.mobile-picker');
  const sidebar = document.querySelector('.sidebar');
  const searchBox = document.querySelector('.search-box');
  const mobileFilterRow = document.createElement('div');
  mobileFilterRow.className = 'mobile-filter-row';
  mobilePicker.prepend(mobileFilterRow);
  const mobile = matchMedia('(max-width: 980px)');
  function positionFilters() {
    if (mobile.matches) mobileFilterRow.append(searchBox, elements.teamFilter);
    else {
      sidebar.querySelector('.sidebar-heading').after(searchBox);
      searchBox.after(elements.teamFilter);
    }
  }
  mobile.addEventListener('change', positionFilters);
  positionFilters();
  const all = document.createElement('button');
  all.type = 'button';
  all.dataset.team = '';
  all.textContent = 'All teams';
  all.setAttribute('aria-pressed', 'true');
  elements.teamFilterOptions.append(all);
  Object.entries(state.teamAssets.teams).sort((a, b) => a[1].name.localeCompare(b[1].name, 'en')).forEach(([key, team]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.team = key;
    button.setAttribute('aria-pressed', 'false');
    const icon = document.createElement('img');
    icon.src = team.image;
    icon.alt = '';
    icon.width = icon.height = 24;
    const name = document.createElement('span');
    name.textContent = team.name;
    button.append(icon, name);
    elements.teamFilterOptions.append(button);
  });
  elements.teamFilterOptions.addEventListener('click', event => {
    const button = event.target.closest('button[data-team]');
    if (!button) return;
    setTeamFilter(button.dataset.team);
    elements.teamFilter.open = false;
    elements.teamFilter.querySelector('summary').focus();
    const entries = getEntries();
    const entry = entries.find(entry => entry.characterIndex === state.characterIndex) ?? entries[0];
    if (entry) selectCharacter(entry.characterIndex, 0, false, entry.skinIndex);
    else { renderCharacterList(); updateNavigation(); updateUrl(); }
  });
  renderCharacterList();
}

function setTeamFilter(key) {
  state.teamFilter = Object.hasOwn(state.teamAssets.teams, key) ? key : '';
  const team = state.teamAssets.teams[state.teamFilter];
  elements.teamFilterName.textContent = team?.name ?? 'All teams';
  elements.teamFilterIcon.hidden = !team;
  if (team) elements.teamFilterIcon.src = team.image;
  elements.teamFilterOptions.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.team === state.teamFilter)));
}

function renderCharacterList(query = "") {
  const filtered = getEntries(query);

  elements.list.innerHTML = filtered.map(({ name, image, characterIndex, skinIndex }) => {
    const active = characterIndex === state.characterIndex && (!state.teamFilter || skinIndex === state.skinIndex);
    return `
    <button class="character-button${active ? " active" : ""}" type="button" data-index="${characterIndex}" data-skin="${skinIndex}" aria-current="${active ? "true" : "false"}">
      <img src="${image}" alt="" width="42" height="42" loading="lazy">
      <span>${name}</span>
      <b aria-hidden="true">›</b>
    </button>
  `; }).join("");
  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-characters';
    empty.textContent = 'No matching characters.';
    elements.list.append(empty);
  }
  elements.characterSelect.replaceChildren(...filtered.map(entry => new Option(entry.name, `${entry.characterIndex}:${entry.skinIndex}`)));
  const selectedEntry = filtered.find(entry => entry.characterIndex === state.characterIndex && (!state.teamFilter || entry.skinIndex === state.skinIndex));
  elements.characterSelect.value = selectedEntry ? `${selectedEntry.characterIndex}:${selectedEntry.skinIndex}` : '';

  elements.resultCount.textContent = query || state.teamFilter
    ? `${filtered.length} result${filtered.length === 1 ? "" : "s"}`
    : `${state.data.characters.length} in alphabetical order`;

  elements.list.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => selectCharacter(Number(button.dataset.index), 0, true, Number(button.dataset.skin)));
  });
}

function renderCharacterHero(character) {
  const skins = getCharacterSkins(character);
  const skin = skins[state.skinIndex] ?? skins[0];
  elements.image.classList.add("changing");
  elements.image.onload = () => elements.image.classList.remove("changing");
  elements.image.onerror = () => elements.image.classList.remove("changing");
  elements.image.src = skin.image;
  elements.image.alt = `${skin.name} sprite`;
  elements.name.textContent = skin.name;
  renderTeam(character, skin);

  elements.skinSelector.innerHTML = skins.map((option, index) => `
    <button class="skin-button${index === state.skinIndex ? " active" : ""}" type="button" data-skin-index="${index}" aria-label="Use ${option.name} skin" title="${option.name}" aria-pressed="${index === state.skinIndex}">
      <img src="${option.image}" alt="" width="38" height="38" loading="lazy">
    </button>
  `).join("");
  elements.skinSelector.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.skinIndex = Number(button.dataset.skinIndex);
      renderCharacterHero(character);
      renderCharacterList(elements.search.value);
      updateNavigation();
      updateUrl();
    });
  });
}

function renderUnitProfile(character) {
  document.querySelectorAll('.perk-tooltip').forEach((tooltip) => tooltip.remove());
  const profile = state.unitProfiles?.[character.name];
  if (!profile) return;
  elements.classIcon.src = profile.classIcon;
  elements.classIcon.alt = `${profile.class} class shield`;
  elements.className.textContent = profile.class;
  const cost = state.unitCosts?.units[character.name];
  const resource = cost && state.unitCosts.resources[cost.resource];
  elements.unitCost.hidden = !resource;
  if (resource) {
    const description = `Base deployment cost: ${cost.amount} ${resource.name}. Before item and team reductions.`;
    elements.unitCost.dataset.resource = cost.resource;
    elements.unitCost.title = description;
    elements.unitCost.setAttribute("aria-label", description);
    elements.costIcon.src = resource.image;
    elements.costIcon.alt = resource.name;
    elements.costAmount.textContent = cost.amount;
  } else {
    elements.costIcon.removeAttribute("src");
    elements.costAmount.textContent = "";
  }
  elements.unitTagline.textContent = profile.tagline;
  elements.unitSummary.textContent = profile.summary;
  elements.perkList.innerHTML = profile.perks.length
    ? profile.perks.map((perk, index) => `
      <button class="perk-badge" type="button" aria-label="${perk.name}" aria-describedby="perk-tooltip-${index}">
        <img src="${perk.image}" alt="${perk.name}" width="36" height="36">
        <span class="perk-tooltip" id="perk-tooltip-${index}" role="tooltip">
          <strong>${perk.name}</strong>
          <span>${getShortPerkDescription(perk.info)}</span>
        </span>
      </button>
    `).join("")
    : '<span class="no-perks">No innate perks</span>';
  elements.perkList.querySelectorAll('.perk-badge').forEach((button) => {
    const tooltip = button.querySelector('.perk-tooltip');
    // Keep tooltips outside the clipped profile card and within the viewport.
    document.body.append(tooltip);
    button.addEventListener('mouseenter', () => showPerkTooltip(button, tooltip));
    button.addEventListener('focus', () => showPerkTooltip(button, tooltip));
    button.addEventListener('click', () => showPerkTooltip(button, tooltip));
    button.addEventListener('mouseleave', hidePerkTooltips);
    button.addEventListener('blur', hidePerkTooltips);
  });
}

function selectCharacter(index, requestedBuild = 0, focusHeading = false, requestedSkin = 0) {
  const total = state.data.characters.length;
  state.characterIndex = (index + total) % total;

  const character = state.data.characters[state.characterIndex];
  const builds = getBuilds(character);
  state.buildIndex = Math.max(0, Math.min(requestedBuild, builds.length - 1));
  const skins = getCharacterSkins(character);
  state.skinIndex = Math.max(0, Math.min(requestedSkin, skins.length - 1));
  renderCharacterHero(character);
  renderUnitProfile(character);
  elements.buildSelect.replaceChildren(...builds.map((build, buildIndex) => new Option(`${build.custom ? 'Custom: ' : ''}${build.label} — ${build.set}`, String(buildIndex))));
  elements.buildSelect.value = String(state.buildIndex);

  if (character.source) {
    elements.source.href = character.source.url;
    elements.source.hidden = false;
  } else {
    elements.source.hidden = true;
  }

  renderBuild();
  renderCharacterList(elements.search.value);
  updateNavigation();
  updateUrl();

  const activeListItem = elements.list.querySelector(".character-button.active");
  activeListItem?.scrollIntoView({ block: "nearest" });
  if (focusHeading) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function renderBuild() {
  const character = state.data.characters[state.characterIndex];
  const build = getBuilds(character)[state.buildIndex];
  elements.buildTier.textContent = build.label;
  elements.observation.textContent = build.observation;
  elements.criterion.textContent = build.criterion;
  elements.scope.textContent = state.data.scope;
  document.querySelector('#editBuild').hidden = !build.custom;
  document.querySelector('#deleteBuild').hidden = !build.custom;

  Object.entries(build.items).forEach(([itemName, item]) => {
    const card = document.querySelector(`[data-item="${itemName}"]`);
    const itemAsset = state.itemAssets?.[build.set]?.items?.[itemName];
    card.querySelector('[data-field="primary"]').textContent = item.primary;
    card.querySelector('[data-field="secondary"]').textContent = item.secondary;
    card.querySelector('[data-field="itemName"]').textContent = itemAsset?.name ?? build.set;
    const image = card.querySelector("[data-item-image]");
    image.src = itemAsset?.image ?? "";
    image.alt = itemAsset ? `${itemAsset.name}, ${itemName} from the ${build.set} set` : "";
  });

  updateUrl();
}

function updateNavigation() {
  const entries = getEntries();
  const index = entries.findIndex(entry => entry.characterIndex === state.characterIndex && (!state.teamFilter || entry.skinIndex === state.skinIndex));
  elements.previous.disabled = elements.next.disabled = entries.length === 0;
  elements.previous.querySelector('strong').textContent = entries.length ? entries[(index - 1 + entries.length) % entries.length].name : 'No results';
  elements.next.querySelector('strong').textContent = entries.length ? entries[(index + 1) % entries.length].name : 'No results';
}

function navigateEntry(direction) {
  const entries = getEntries();
  if (!entries.length) return;
  const index = entries.findIndex(entry => entry.characterIndex === state.characterIndex && (!state.teamFilter || entry.skinIndex === state.skinIndex));
  const entry = entries[(index + direction + entries.length) % entries.length];
  selectCharacter(entry.characterIndex, 0, true, entry.skinIndex);
}

function renderSources() {
  elements.sources.innerHTML = state.data.generalSources.map((source) => `
    <li><a href="${source.url}" target="_blank" rel="noreferrer">${source.name}</a> — ${source.usage}</li>
  `).join("");
}

function connectEvents() {
  elements.teamBadge.addEventListener("mouseenter", showTeamTooltip);
  elements.teamBadge.addEventListener("mouseleave", scheduleTeamTooltipHide);
  elements.teamBadge.addEventListener("focus", showTeamTooltip);
  elements.teamBadge.addEventListener("blur", hideTeamTooltip);
  elements.teamBadge.addEventListener("click", showTeamTooltip);
  elements.teamTooltip.addEventListener("mouseenter", () => clearTimeout(showTeamTooltip.hideTimer));
  elements.teamTooltip.addEventListener("mouseleave", scheduleTeamTooltipHide);
  window.addEventListener("resize", hideTeamTooltip);
  window.addEventListener("scroll", hideTeamTooltip, { passive: true });
  window.addEventListener("resize", hidePerkTooltips);
  window.addEventListener("scroll", hidePerkTooltips, { passive: true });
  document.addEventListener("pointerdown", (event) => {
    if (!elements.teamFilter.contains(event.target)) elements.teamFilter.open = false;
    if (!elements.teamBadge.contains(event.target) && !elements.teamTooltip.contains(event.target)) hideTeamTooltip();
    if (!event.target.closest('.perk-badge')) hidePerkTooltips();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      elements.teamFilter.open = false;
      hideTeamTooltip();
      hidePerkTooltips();
    }
  });
  elements.themeToggle.addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
  });
  elements.search.addEventListener("input", (event) => { renderCharacterList(event.target.value); updateNavigation(); });
  elements.characterSelect.addEventListener("change", (event) => {
    const [index, skin] = event.target.value.split(':').map(Number);
    selectCharacter(index, 0, true, skin);
  });
  elements.buildSelect.addEventListener("change", (event) => {
    state.buildIndex = Number(event.target.value);
    renderBuild();
  });
  elements.previous.addEventListener("click", () => navigateEntry(-1));
  elements.next.addEventListener("click", () => navigateEntry(1));
  elements.copyLink.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Build link copied.");
    } catch {
      showToast("Copy the address shown in your browser.");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !event.target.closest('input, textarea, select, dialog, [contenteditable]')) {
      event.preventDefault();
      elements.search.focus();
    }
  });
}

async function init() {
  try {
    const responses = await Promise.all([
      fetch("data/personagens.json?v=8"),
      fetch("data/item-assets.json?v=8"),
      fetch("data/unit-assets.json?v=8"),
      fetch("data/unit-profiles.json?v=8"),
      fetch("data/team-assets.json?v=8"),
      fetch("data/unit-costs.json?v=14"),
    ]);
    if (responses.some((response) => !response.ok)) {
      throw new Error(`HTTP failure ${responses.map((response) => response.status).join("/")}`);
    }
    [state.data, state.itemAssets, state.unitAssets, state.unitProfiles, state.teamAssets, state.unitCosts] = await Promise.all(responses.map((response) => response.json()));

    applyTheme(document.documentElement.dataset.theme, false);
    buildCharacterControls();
    renderSources();
    connectEvents();
    await initAdmin({
      characters: state.data.characters, itemAssets: state.itemAssets, showToast,
      getCharacter: () => state.data.characters[state.characterIndex],
      getBuild: () => getBuilds(state.data.characters[state.characterIndex])[state.buildIndex],
      onBuildsChanged(builds, savedId) {
        const previousId = getBuilds(state.data.characters[state.characterIndex])[state.buildIndex]?.id;
        state.customBuilds = builds;
        if (state.ready) {
          const current = state.data.characters[state.characterIndex];
          const index = Math.max(0, getBuilds(current).findIndex(build => build.id === (savedId ?? previousId)));
          selectCharacter(state.characterIndex, index, false, state.skinIndex);
        }
      },
    });

    const requested = getRequestedState();
    setTeamFilter(requested.team);
    const characterIndex = Math.max(0, state.data.characters.findIndex(
      (character) => normalize(character.name) === normalize(requested.character),
    ));
    const character = state.data.characters[characterIndex];
    const buildIndex = Math.max(0, getBuilds(character).findIndex(
      (build) => requested.build ? build.id === requested.build : normalize(build.set) === normalize(requested.set),
    ));
    const skinIndex = Math.max(0, getCharacterSkins(character).findIndex(
      (skin) => normalize(skin.name) === normalize(requested.skin),
    ));
    state.ready = true;
    selectCharacter(characterIndex, buildIndex, false, skinIndex);

    elements.loading.hidden = true;
    elements.content.hidden = false;
  } catch (error) {
    console.error(error);
    elements.loading.hidden = true;
    elements.error.hidden = false;
  }
}

init();
