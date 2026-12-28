import { PRIMARY_STATS, SECONDARY_STATS, SLOT_ORDER } from './shared/catalog.js';

const $ = id => document.getElementById(id);
const titleCase = value => value[0].toUpperCase() + value.slice(1);

async function request(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', signal: AbortSignal.timeout(15000), ...options });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error?.message ?? body.error ?? 'The request could not be completed.');
    error.status = response.status;
    throw error;
  }
  return body;
}

export async function initAdmin({ characters, itemAssets, getCharacter, getBuild, onBuildsChanged, showToast }) {
  let version;
  let admin = false;
  let editing;
  let deleting;
  let dirty = false;
  let saving = false;
  const dialog = $('buildEditor');
  const form = $('buildForm');
  const fieldsets = new Map();

  function showError(message) {
    $('editorError').textContent = message;
    $('editorError').hidden = !message;
  }

  async function reloadBuilds() {
    try {
      const data = await request('/api/builds');
      version = data.version;
      onBuildsChanged(data.builds);
      $('customBuildNotice').hidden = true;
    } catch {
      $('customBuildNotice').hidden = false;
    }
  }

  async function refreshSession() {
    try {
      const session = await request('/api/session');
      admin = session.admin;
      $('adminLogin').hidden = admin;
      $('adminLogout').hidden = !admin;
      $('adminBuildActions').hidden = !admin;
      $('adminLogin').disabled = !session.configured;
      $('adminLogin').title = session.configured ? 'Koala Boy Login · Sign in with Vercel' : 'Koala Boy Login is being configured';
    } catch {
      admin = false;
      $('adminBuildActions').hidden = true;
      $('adminLogout').hidden = true;
      $('adminLogin').hidden = false;
      $('adminLogin').disabled = true;
      $('adminLogin').title = 'Koala Boy Login is temporarily unavailable';
    }
  }

  $('adminLogin').addEventListener('click', async () => {
    $('adminLogin').disabled = true;
    try {
      const result = await request('/api/auth/sign-in/social', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'vercel', callbackURL: location.origin + location.pathname + location.search, errorCallbackURL: location.origin + '/?login=failed' }),
      });
      if (!result.url || new URL(result.url).origin !== 'https://vercel.com') throw new Error('Sign-in is unavailable.');
      location.assign(result.url);
    } catch (error) {
      showToast(error.message);
      $('adminLogin').disabled = false;
    }
  });

  $('adminLogout').addEventListener('click', async () => {
    try {
      await request('/api/auth/sign-out', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      admin = false;
      if (dialog.open) dialog.close();
      if ($('deleteBuildDialog').open) $('deleteBuildDialog').close();
      await refreshSession();
      showToast('Signed out.');
    } catch { showToast('Sign-out failed. Please try again.'); }
  });

  $('buildSet').replaceChildren(...Object.keys(itemAssets).sort((a, b) => a.localeCompare(b)).map(set => new Option(set, set)));

  function renderPriorities(slot, values) {
    const list = fieldsets.get(slot).querySelector('.priority-list');
    list.replaceChildren();
    values.forEach((value, index) => {
      const row = document.createElement('li');
      const select = document.createElement('select');
      select.setAttribute('aria-label', `${titleCase(slot)} priority ${index + 1}`);
      select.required = true;
      select.append(new Option('Choose attribute', ''), ...SECONDARY_STATS.filter(stat => stat === value || !values.includes(stat)).map(stat => new Option(stat, stat)));
      select.value = value;
      select.addEventListener('change', () => {
        const next = priorities(slot); next[index] = select.value;
        renderPriorities(slot, next);
        fieldsets.get(slot).querySelectorAll('.priority-list select')[index].focus();
        dirty = true;
      });
      row.append(select);
      for (const [label, glyph, action, disabled] of [
        [`Move ${titleCase(slot)} priority ${index + 1} up`, '↑', 'up', index === 0],
        [`Move ${titleCase(slot)} priority ${index + 1} down`, '↓', 'down', index === values.length - 1],
        [`Remove ${titleCase(slot)} priority ${index + 1}`, '×', 'remove', values.length === 1],
      ]) {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'priority-button'; button.textContent = glyph;
        button.setAttribute('aria-label', label); button.disabled = disabled;
        button.addEventListener('click', () => {
          const next = priorities(slot);
          let focusIndex = index;
          if (action === 'remove') { next.splice(index, 1); focusIndex = Math.min(index, next.length - 1); }
          else { focusIndex += action === 'up' ? -1 : 1; [next[index], next[focusIndex]] = [next[focusIndex], next[index]]; }
          renderPriorities(slot, next); dirty = true;
          fieldsets.get(slot).querySelectorAll('.priority-list select')[focusIndex].focus();
        });
        row.append(button);
      }
      list.append(row);
    });
    fieldsets.get(slot).querySelector('.add-priority').disabled = values.length >= 6;
  }

  function priorities(slot) {
    return [...fieldsets.get(slot).querySelectorAll('.priority-list select')].map(select => select.value);
  }

  for (const slot of SLOT_ORDER) {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'editor-item';
    const legend = document.createElement('legend');
    legend.textContent = titleCase(slot);
    const image = document.createElement('img');
    image.className = 'editor-item-image'; image.alt = ''; image.width = image.height = 48;
    const primaryLabel = document.createElement('label');
    primaryLabel.className = 'editor-field'; primaryLabel.append('Primary attribute');
    const primary = document.createElement('select');
    primary.className = 'editor-primary'; primary.required = true;
    primary.setAttribute('aria-label', `${titleCase(slot)} primary attribute`);
    primary.append(...PRIMARY_STATS[slot].map(stat => new Option(stat, stat)));
    primaryLabel.append(primary);
    const hint = document.createElement('p'); hint.className = 'priority-hint'; hint.textContent = 'Secondary attributes · highest priority first';
    const list = document.createElement('ol'); list.className = 'priority-list';
    const add = document.createElement('button'); add.type = 'button'; add.className = 'button button-secondary add-priority'; add.textContent = '+ Add priority';
    add.setAttribute('aria-label', `Add ${titleCase(slot)} priority`);
    add.addEventListener('click', () => {
      const values = priorities(slot); if (values.length >= 6) return;
      renderPriorities(slot, [...values, '']); dirty = true;
      fieldset.querySelectorAll('.priority-list select')[values.length].focus();
    });
    fieldset.append(legend, image, primaryLabel, hint, list, add);
    $('editorItems').append(fieldset); fieldsets.set(slot, fieldset);
  }

  function updateImages() {
    for (const [slot, fieldset] of fieldsets) fieldset.querySelector('img').src = itemAssets[$('buildSet').value].items[slot].image;
  }
  $('buildSet').addEventListener('change', updateImages);

  function openEditor(build, editMode = false) {
    if (!admin) return;
    editing = editMode && build?.id ? build : null;
    const character = getCharacter();
    $('editorCharacter').textContent = character.name;
    $('buildEditorTitle').textContent = editing ? 'Edit custom build' : 'Create a custom build';
    $('saveBuild').textContent = editing ? 'Save changes' : 'Publish build';
    $('buildName').value = editing?.name ?? '';
    $('buildSet').value = build?.set ?? Object.keys(itemAssets)[0];
    $('buildObservation').value = editing?.observation ?? '';
    $('buildCriterion').value = editing?.criterion ?? '';
    for (const [slot, fieldset] of fieldsets) {
      fieldset.querySelector('.editor-primary').value = build?.items[slot]?.primary ?? PRIMARY_STATS[slot][0];
      let values = build?.items[slot]?.secondary ?? [''];
      if (typeof values === 'string') values = values.split(' > ').map(value => value === 'Flat HP' ? 'HP' : value);
      values = [...new Set(values.filter(value => SECONDARY_STATS.includes(value)))].slice(0, 6);
      renderPriorities(slot, values.length ? values : ['']);
    }
    showError(''); updateImages(); dirty = false;
    dialog.showModal(); $('buildName').focus();
  }

  function closeEditor() {
    if (saving) return;
    if (dirty && !confirm('Discard your unsaved build changes?')) return;
    dialog.close();
  }
  $('createBuild').addEventListener('click', () => openEditor(getBuild()));
  $('editBuild').addEventListener('click', () => {
    const build = getBuild();
    if (!build.custom) return;
    // Display builds use a string for secondary attributes; the editor accepts both formats.
    openEditor(build, true);
  });
  $('closeEditor').addEventListener('click', closeEditor);
  $('cancelEditor').addEventListener('click', closeEditor);
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeEditor(); });
  form.addEventListener('input', () => { dirty = true; });
  form.addEventListener('change', () => { dirty = true; });
  window.addEventListener('beforeunload', event => { if (dialog.open && dirty) { event.preventDefault(); event.returnValue = ''; } });

  async function mutate(method, payload) {
    if (!version) throw new Error('Reload custom builds before saving.');
    try {
      const data = await request('/api/builds', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, version }) });
      version = data.version; onBuildsChanged(data.builds, data.savedId);
      return data;
    } catch (error) {
      if (error.status === 409) {
        await reloadBuilds();
        throw new Error('Builds changed in another tab. The latest list has been loaded. Your draft is preserved; review it before saving again.');
      }
      if (error.status === 403 || error.status === 401) {
        await refreshSession();
        throw new Error('Your Koala Boy session expired. Sign in again; your draft is still open.');
      }
      throw error;
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (saving || !form.reportValidity()) return;
    const build = {
      character: editing?.character ?? getCharacter().name,
      name: $('buildName').value, set: $('buildSet').value,
      observation: $('buildObservation').value, criterion: $('buildCriterion').value,
      items: Object.fromEntries(SLOT_ORDER.map(slot => [slot, { primary: fieldsets.get(slot).querySelector('.editor-primary').value, secondary: priorities(slot) }])),
    };
    saving = true; $('saveBuild').disabled = true; $('saveBuild').textContent = 'Saving…'; showError('');
    try {
      await mutate(editing ? 'PUT' : 'POST', { id: editing?.id, build });
      dirty = false; dialog.close(); showToast(editing ? 'Build updated.' : 'Custom build published.');
    } catch (error) { showError(error.message); }
    finally { saving = false; $('saveBuild').disabled = false; $('saveBuild').textContent = editing ? 'Save changes' : 'Publish build'; }
  });

  $('deleteBuild').addEventListener('click', () => {
    const build = getBuild(); if (!admin || !build.custom) return;
    deleting = build;
    $('deleteBuildMessage').textContent = `“${build.name}” will be removed from ${build.character}. The three original recommendations will remain available.`;
    $('deleteBuildError').hidden = true;
    $('deleteBuildDialog').showModal();
  });
  $('cancelDeleteBuild').addEventListener('click', () => $('deleteBuildDialog').close());
  $('confirmDeleteBuild').addEventListener('click', async () => {
    $('confirmDeleteBuild').disabled = true;
    try {
      await mutate('DELETE', { id: deleting.id });
      $('deleteBuildDialog').close(); showToast('Custom build deleted.');
    } catch (error) { $('deleteBuildError').textContent = error.message; $('deleteBuildError').hidden = false; }
    finally { $('confirmDeleteBuild').disabled = false; }
  });
  $('retryCustomBuilds').addEventListener('click', reloadBuilds);
  await Promise.allSettled([reloadBuilds(), refreshSession()]);
  if (new URLSearchParams(location.search).get('login') === 'failed') showToast('Koala Boy Login failed. Only the site owner can manage builds.');
}
