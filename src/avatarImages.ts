import type { AvatarConfig, EquipmentSlot } from './avatars';

export interface AvatarLayer { id: string; file: string; className: string; mask?: 'head-skin' | 'hands' | 'crown-front' | 'headphones-front' }
export const avatarAsset = (file: string) => `${import.meta.env.BASE_URL}avatars/layered-v1/${file}.png`;

// Frame the actual piece independently of card dimensions and the full-figure padding.
const equipmentFrames: Record<string, [number, number, number, number]> = {
  headband: [437, 255, 396, 171], visor: [422, 240, 421, 184], cap: [420, 141, 437, 269],
  headphones: [373, 128, 510, 390], 'top-hat': [399, 51, 465, 353], crown: [403, 117, 444, 288],
  'headphones-perspective-v3': [373, 128, 510, 390],
  sunglasses: [512, 370, 384, 148], 'star-glasses': [501, 323, 336, 175],
  'aviator-glasses': [465, 370, 425, 160], 'ski-goggles': [455, 380, 465, 225],
  'war-paint': [485, 500, 370, 95], 'round-glasses': [490, 375, 395, 165],
  'viking-beard': [460, 430, 385, 310],
  'chin-tuft': [596, 511, 128, 137],
  'braided-goatee': [576, 517, 174, 226],
  'heisenberg-goatee': [518, 443, 251, 203],
  eyepatch: [476, 333, 361, 178], monocle: [789, 387, 146, 244],
  moustache: [605, 384, 151, 74], handlebar: [566, 390, 215, 88],
  'shirt-mint': [477, 510, 318, 314], hoodie: [345, 474, 556, 392],
  'skull-tee': [372, 508, 511, 342], 'leather-jacket': [345, 497, 566, 353],
  wristbands: [399, 687, 463, 129], watch: [746, 733, 146, 177], medal: [542, 546, 215, 260],
  'bunny-ears': [408, 8, 467, 395], 'cowboy-hat': [368, 130, 520, 301],
  scar: [749, 453, 86, 73], 'deal-with-it': [438, 405, 419, 116], earrings: [437, 482, 414, 99],
  'short-beard': [497, 426, 295, 174], 'long-beard': [451, 425, 381, 319],
  poncho: [332, 510, 588, 500], necktie: [559, 593, 198, 367], 'bow-tie': [535, 587, 238, 123],
  'necktie-front-v2': [614, 640, 142, 320],
  beanie: [400, 65, 430, 340], 'wizard-hat': [380, 0, 475, 400], 'knight-helmet': [395, 140, 450, 400],
  'plaid-shirt': [345, 490, 550, 380], 'varsity-jacket': [340, 490, 555, 380], 'hawaiian-shirt': [370, 495, 490, 365],
  'trail-bandana': [360, 155, 465, 510],
  'astronaut-helmet': [389, 164, 468, 413],
  'snow-pom-hat': [393, 141, 472, 582],
  'silver-chain': [542, 562, 250, 131],
  'shoulder-towel': [417, 533, 223, 243],
  'formal-suit': [340, 496, 570, 388],
  'explorer-vest': [379, 510, 483, 361],
  'retro-tee': [345, 490, 555, 380],
  'french-beret': [390, 120, 477, 316],
  'bucket-hat': [369, 126, 516, 285],
  'pirate-hat': [339, 91, 574, 335],
  'heart-glasses': [397, 355, 459, 164],
  'nose-bandage': [680, 452, 158, 104],
  'septum-ring': [626, 421, 80, 66],
  'basketball-jersey': [476, 513, 319, 310],
  'mechanic-coveralls': [355, 504, 541, 667],
  'beach-shirt': [381, 501, 494, 373],
  'striped-scarf': [471, 506, 333, 332],
  'crossbody-bag': [439, 544, 389, 390],
  'trail-backpack': [365, 533, 510, 428],
};
export const equipmentViewBox = (file: string) => equipmentFrames[file]?.join(' ') ?? '0 0 1254 1254';

const clothing = new Set(['hoodie', 'skull-tee', 'leather-jacket', 'poncho', 'plaid-shirt', 'varsity-jacket', 'hawaiian-shirt', 'formal-suit', 'explorer-vest', 'retro-tee', 'basketball-jersey', 'mechanic-coveralls', 'beach-shirt']);
export const longSleevedShirts = new Set<string>(['hoodie', 'leather-jacket', 'plaid-shirt', 'varsity-jacket', 'formal-suit']);
const wristbands = new Set(['wristbands', 'goldbands']);
const extraFile = (id: string) => wristbands.has(id) ? 'wristbands' : id === 'necktie' ? 'necktie-front-v2' : id;

/** All saved choices share one registered square canvas. No model renderer is needed. */
export function avatarLayers(avatar: AvatarConfig): AvatarLayer[] {
  const layers: AvatarLayer[] = [];
  const headFile = avatar.head === 'headphones' ? 'headphones-perspective-v3' : avatar.head;
  if (avatar.head === 'crown' || avatar.head === 'headphones') layers.push({ id: 'head-back', file: headFile, className: `avatar-head-layer avatar-head-back head-${avatar.head}` });
  const covered = avatar.head === 'astronaut-helmet';
  const hasBack = !covered && ['long', 'bob', 'ponytail', 'long-straight', 'long-curly'].includes(avatar.hair);
  const underCap = ['cap', 'top-hat', 'cowboy-hat', 'beanie', 'wizard-hat', 'knight-helmet', 'trail-bandana', 'snow-pom-hat', 'french-beret', 'bucket-hat', 'pirate-hat'].includes(avatar.head);
  const hairClass = `hair-tone-${avatar.hairColor}${underCap ? ' under-cap' : ''}`;
  if (avatar.extra === 'trail-backpack') layers.push({ id: 'extra-back', file: avatar.extra, className: 'avatar-backpack-back' });
  if (hasBack) layers.push({ id: 'hair-back', file: `hair-${avatar.hair}`, className: `avatar-hair-back ${hairClass}` });
  layers.push({ id: 'base', file: avatar.skin === 'peach' ? 'base' : `base-${avatar.skin}`, className: 'avatar-base-layer' });
  if (avatar.shirt === 'formal-suit') layers.push({ id: 'trousers', file: 'formal-suit-trousers', className: 'avatar-shirt-layer suit-trousers' });
  if (avatar.shirt !== 'blue') layers.push({ id: 'shirt', file: clothing.has(avatar.shirt) ? avatar.shirt : 'shirt-mint', className: `avatar-shirt-layer shirt-tone-${avatar.shirt}` });
  if (longSleevedShirts.has(avatar.shirt) || ['hawaiian-shirt', 'mechanic-coveralls', 'beach-shirt'].includes(avatar.shirt)) layers.push({ id: 'head-skin', file: avatar.skin === 'peach' ? 'base' : `base-${avatar.skin}`, className: 'avatar-head-skin-layer', mask: 'head-skin' });
  if (avatar.shirt !== 'blue') layers.push({ id: 'hands', file: avatar.skin === 'peach' ? 'base' : `base-${avatar.skin}`, className: 'avatar-hands-layer', mask: 'hands' });
  const whiteStreak = avatar.hair === 'short-white-streak';
  if (!covered && avatar.hair !== 'bald') layers.push({ id: 'hair-front', file: whiteStreak ? 'hair-wavy' : `hair-${avatar.hair}`, className: `avatar-hair-front ${hairClass}${hasBack ? ' has-back-layer' : ''}` });
  if (!covered && whiteStreak) {
    layers.push({ id: 'hair-streak', file: 'hair-short-white-streak', className: `avatar-hair-front avatar-hair-streak${underCap ? ' under-cap' : ''}` });
  }
  if (avatar.extra !== 'none') layers.push({ id: 'extra', file: extraFile(avatar.extra), className: `avatar-extra-layer extra-tone-${avatar.extra}` });
  if (avatar.facialHair && avatar.facialHair !== 'none') layers.push({ id: 'facialHair', file: avatar.facialHair, className: `avatar-facial-hair-layer facial-hair-${avatar.facialHair} hair-tone-${avatar.hairColor}` });
  if (avatar.face && avatar.face !== 'none') layers.push({ id: 'face', file: avatar.face, className: `avatar-face-layer face-${avatar.face}` });
  if (avatar.head !== 'none') layers.push({ id: 'head', file: headFile, className: `avatar-head-layer head-${avatar.head}`, ...(avatar.head === 'crown' || avatar.head === 'headphones' ? { mask: `${avatar.head}-front` as 'crown-front' | 'headphones-front' } : {}) });
  return layers;
}

export function equipmentImage(slot: EquipmentSlot, id: string): { file: string; className: string } | null {
  if (id === 'none') return null;
  if (slot === 'shirt') return { file: clothing.has(id) ? id : 'shirt-mint', className: `sample-shirt sample-${id} shirt-tone-${id}` };
  if (slot === 'extra') return { file: extraFile(id), className: `sample-extra sample-${id} extra-tone-${id}` };
  if (slot === 'face') return { file: id, className: `sample-face sample-${id}` };
  if (slot === 'facialHair') return { file: id, className: 'sample-moustache' };
  return { file: id === 'headphones' ? 'headphones-perspective-v3' : id, className: `sample-head sample-${id}` };
}
