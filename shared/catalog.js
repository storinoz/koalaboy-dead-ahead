export const SLOT_ORDER = ['cup', 'watch', 'knife', 'book'];
export const PRIMARY_STATS = {
  cup: ['HP'],
  watch: ['Preparation Time', 'Agility'],
  knife: ['Melee Damage', 'Ranged Damage'],
  book: ['HP %', 'Melee Damage %', 'Ranged Damage %', 'Critical Chance %', 'Critical Damage %'],
};
export const SECONDARY_STATS = [
  'Cost ↓', 'Preparation ↓', 'HP', 'HP %', 'Melee Damage', 'Melee Damage %',
  'Ranged Damage', 'Ranged Damage %', 'Critical Chance', 'Critical Damage', 'Agility', 'Range',
];

const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('en-US').trim();

export function characterEntries(characters, unitAssets, teamAssets, team = '', query = '') {
  const search = normalize(query);
  const entries = characters.flatMap((character, characterIndex) => {
    const skins = unitAssets[character.name]?.skins ?? [{ name: character.name, image: character.image, primary: true }];
    if (!team) {
      if (![character.name, ...skins.map(skin => skin.name)].some(name => normalize(name).includes(search))) return [];
      const skinIndex = Math.max(0, skins.findIndex(skin => skin.primary));
      return [{ characterIndex, skinIndex, name: character.name, image: skins[skinIndex].image }];
    }
    return skins.flatMap((skin, skinIndex) => {
      if (teamAssets.units[character.name]?.[skin.name] !== team) return [];
      if (![character.name, skin.name].some(name => normalize(name).includes(search))) return [];
      return [{ characterIndex, skinIndex, name: skin.name, image: skin.image }];
    });
  });
  return entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

export function customBuildToDisplay(build) {
  return {
    ...build, label: build.name, custom: true,
    items: Object.fromEntries(SLOT_ORDER.map(slot => [slot, {
      primary: build.items[slot].primary,
      secondary: build.items[slot].secondary.join(' > '),
    }])),
  };
}
