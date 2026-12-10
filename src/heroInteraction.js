/** Stable gameplay classification for throwable inventory IDs. Chair IDs must never fall through to rock/bottle geometry. */
export function resolveThrowableKind(value) {
  const id = String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!id) return 'bottle';
  if (/chair|seat|folding/.test(id)) return 'chair';
  if (/flash|stun/.test(id)) return 'flashbang';
  if (/molotov|fire_bottle|incendiary/.test(id)) return 'molotov';
  if (/grenade|frag/.test(id)) return 'grenade';
  if (/rock|stone|stone_/.test(id)) return 'rock';
  if (/bottle|glass/.test(id)) return 'bottle';
  return 'bottle';
}

const FIREARMS = /^(colt|glock17|eagle|revolver38|uzi|mp5|mini_uzi|ak47|m4a1|m16|shotgun|combat_shotgun|sniper|rpg|minigun)$/;
export function getEquippedWeaponIdleAction(value) {
  const id = String(value || '').toLowerCase();
  return FIREARMS.test(id) ? 'pistolIdle' : null;
}
