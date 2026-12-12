import type { AvatarConfig, EquipmentSlot } from './avatars';

export interface AvatarLayer { id: string; file: string; className: string; mask?: 'head-skin' | 'hands' | 'crown-front' | 'headphones-front' }
export const avatarAsset = (file: string) => `${import.meta.env.BASE_URL}avatars/layered-v1/${file}.png`;
export const avatarBackgroundAsset = (id?: AvatarConfig['background']) =>
  id && id !== 'none' ? `${import.meta.env.BASE_URL}avatars/backgrounds/${id}.webp` : undefined;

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
  'ducktail-beard': [507, 515, 257, 167],
  'wizard-ring-beard': [462, 452, 368, 439],
  'dali-moustache': [583, 389, 193, 86],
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
  'grand-wizard-hat': [211, 5, 897, 672],
  'chef-hat': [357, 32, 528, 413],
  'sailor-hat': [402, 142, 442, 274],
  'snorkel-mask': [349, 185, 591, 525],
  'venetian-mask': [399, 363, 536, 276],
  'cat-eye-glasses': [305, 374, 712, 230],
  'coach-whistle': [538, 556, 237, 383],
  'neck-kerchief': [514, 647, 268, 254],
  'adventurer-cape': [377, 513, 500, 436],
  'jiu-jitsu-gi': [350, 511, 547, 664],
  'astronaut-suit': [349, 512, 555, 661],
  'aviator-jacket': [286, 496, 671, 420],
  'lightning-band-tee': [379, 514, 494, 329],
  'chef-apron': [374, 516, 489, 517],
  'jester-hat': [390, 39, 489, 295],
  'engineer-cap': [413, 128, 417, 217],
  'detective-hat': [404, 52, 436, 292],
  'firefighter-helmet': [384, 30, 476, 319],
  'beekeeper-hat': [357, 116, 558, 439],
  'santa-hat': [405, 48, 489, 306],
  'wizard-robe': [352, 520, 550, 475],
  'yellow-raincoat': [365, 519, 516, 295],
  'matrix-coat': [365, 520, 522, 492],
  'beard-stubble': [492, 402, 310, 121],
  'imperial-beard': [465, 367, 352, 153],
  'wide-sideburns': [460, 324, 347, 129],
  'neck-camera': [553, 523, 168, 232],
  'gym-gloves': [428, 715, 422, 107],
  'champion-sash': [504, 537, 247, 261],
  'jason-mask': [488, 276, 299, 255],
  'green-mask': [486, 272, 308, 262],
  'hex-glasses': [514, 340, 290, 86],
  'samurai-armor': [375, 521, 503, 292],
  'detective-coat': [365, 521, 516, 284],
  'baseball-uniform': [369, 528, 510, 279],
  'cinema-3d': [511, 334, 293, 95],
  'lab-goggles': [495, 328, 319, 106],
  'ninja-mask': [496, 381, 300, 143],
  'crossbody-canteen': [457, 543, 363, 492],
  'explorer-hat': [365, 130, 520, 220],
  'viking-helmet': [421, 138, 460, 281],
  'military-beret': [409, 120, 433, 198],
  'lumberjack-beard': [476, 424, 351, 218],
  'walrus-moustache': [560, 408, 224, 97],
  'horseshoe-moustache': [581, 404, 181, 119],
  'lifting-belt': [487, 728, 308, 89],
  'gym-id-badge': [538, 530, 217, 240],
  'captain-armband': [433, 550, 139, 112],
};
export const equipmentViewBox = (file: string) => equipmentFrames[file]?.join(' ') ?? '0 0 1254 1254';

// The paths follow the inner edge of each front collar on the registered PNG.
// New garments should have this area transparent in their source art.
export const backCollarCutouts: Readonly<Record<string, string>> = {
  'formal-suit': 'M568 488H686V520Q683 539 648 556Q601 540 568 521Z',
  'mechanic-coveralls': 'M575 487H686V523C687 543 670 573 651 591C633 569 600 554 578 529Z',
  'plaid-shirt': 'M570 488H685L685 527Q686 561 651 566Q622 566 601 548L574 520Z',
  'hawaiian-shirt': 'M570 490H693V529Q691 568 659 572Q618 568 596 548L574 528Z',
  'beach-shirt': 'M574 487H693V531Q695 561 668 574Q637 578 614 561Q593 548 580 533Z',
  'varsity-jacket': 'M567 482H688V511Q683 540 668 559Q637 568 612 556L583 529Z',
  'leather-jacket': 'M575 482H690V512Q687 546 670 559Q648 569 620 557Q592 545 579 523Z',
  hoodie: 'M493 466H744V504C727 516 708 538 692 557C670 581 647 579 624 563C585 536 536 518 493 506Z',
  'retro-tee': 'M575 489H702V527C704 549 683 567 650 567Q607 568 579 535Z',
  'skull-tee': 'M545 495H724V535Q711 536 700 553L690 569Q658 581 624 573Q596 564 573 543L545 539Z',
  'adventurer-cape': 'M527 508H742V534Q728 536 716 555L707 563H589Q571 550 554 546L529 537Z',
};

const clothing = new Set(['hoodie', 'skull-tee', 'leather-jacket', 'poncho', 'plaid-shirt', 'varsity-jacket', 'hawaiian-shirt', 'formal-suit', 'explorer-vest', 'retro-tee', 'basketball-jersey', 'mechanic-coveralls', 'beach-shirt', 'astronaut-suit', 'jiu-jitsu-gi', 'adventurer-cape', 'aviator-jacket', 'lightning-band-tee', 'chef-apron', 'samurai-armor', 'detective-coat', 'baseball-uniform', 'wizard-robe', 'yellow-raincoat', 'matrix-coat']);
export const fullCoveralls = new Set<string>(['mechanic-coveralls', 'astronaut-suit', 'jiu-jitsu-gi']);
export const longSleevedShirts = new Set<string>(['hoodie', 'leather-jacket', 'plaid-shirt', 'varsity-jacket', 'formal-suit', 'aviator-jacket', 'detective-coat', 'wizard-robe', 'yellow-raincoat', 'matrix-coat']);
const wristbands = new Set(['wristbands', 'goldbands']);
const extraFile = (id: string) => wristbands.has(id) ? 'wristbands' : id === 'necktie' ? 'necktie-front-v2' : id;

/** All saved choices share one registered square canvas. No model renderer is needed. */
export function avatarLayers(avatar: AvatarConfig): AvatarLayer[] {
  const layers: AvatarLayer[] = [];
  const headFile = avatar.head === 'headphones' ? 'headphones-perspective-v3' : avatar.head;
  if (avatar.head === 'crown' || avatar.head === 'headphones') layers.push({ id: 'head-back', file: headFile, className: `avatar-head-layer avatar-head-back head-${avatar.head}` });
  const covered = avatar.head === 'astronaut-helmet';
  const hasBack = !covered && ['long', 'bob', 'ponytail', 'long-straight', 'long-curly'].includes(avatar.hair);
  const underCap = ['cap', 'top-hat', 'cowboy-hat', 'beanie', 'wizard-hat', 'knight-helmet', 'trail-bandana', 'snow-pom-hat', 'french-beret', 'bucket-hat', 'pirate-hat', 'chef-hat', 'grand-wizard-hat', 'sailor-hat', 'jester-hat', 'engineer-cap', 'detective-hat', 'firefighter-helmet', 'beekeeper-hat', 'santa-hat', 'explorer-hat', 'viking-helmet', 'military-beret'].includes(avatar.head);
  const hairClass = `hair-tone-${avatar.hairColor}${underCap ? ' under-cap' : ''}`;
  if (avatar.extra === 'trail-backpack') layers.push({ id: 'extra-back', file: avatar.extra, className: 'avatar-backpack-back' });
  if (hasBack) layers.push({ id: 'hair-back', file: `hair-${avatar.hair}`, className: `avatar-hair-back ${hairClass}` });
  layers.push({ id: 'base', file: avatar.skin === 'peach' ? 'base' : `base-${avatar.skin}`, className: 'avatar-base-layer' });
  if (avatar.shirt === 'formal-suit') layers.push({ id: 'trousers', file: 'formal-suit-trousers', className: 'avatar-shirt-layer suit-trousers' });
  if (avatar.shirt !== 'blue') layers.push({ id: 'shirt', file: clothing.has(avatar.shirt) ? avatar.shirt : 'shirt-mint', className: `avatar-shirt-layer shirt-tone-${avatar.shirt}` });
  if (longSleevedShirts.has(avatar.shirt) || fullCoveralls.has(avatar.shirt) || ['hawaiian-shirt', 'beach-shirt', 'adventurer-cape', 'lightning-band-tee', 'chef-apron', 'samurai-armor', 'baseball-uniform'].includes(avatar.shirt)) layers.push({ id: 'head-skin', file: avatar.skin === 'peach' ? 'base' : `base-${avatar.skin}`, className: 'avatar-head-skin-layer', mask: 'head-skin' });
  if (avatar.shirt !== 'blue' && avatar.shirt !== 'astronaut-suit') layers.push({ id: 'hands', file: avatar.skin === 'peach' ? 'base' : `base-${avatar.skin}`, className: 'avatar-hands-layer', mask: 'hands' });
  const whiteStreak = avatar.hair === 'short-white-streak';
  if (!covered && avatar.hair !== 'bald') layers.push({ id: 'hair-front', file: whiteStreak ? 'hair-wavy' : `hair-${avatar.hair}`, className: `avatar-hair-front ${hairClass}${hasBack ? ' has-back-layer' : ''}` });
  if (!covered && whiteStreak) {
    layers.push({ id: 'hair-streak', file: 'hair-short-white-streak', className: `avatar-hair-front avatar-hair-streak${underCap ? ' under-cap' : ''}` });
  }
  if (avatar.extra !== 'none') layers.push({ id: 'extra', file: extraFile(avatar.extra), className: `avatar-extra-layer extra-tone-${avatar.extra}` });
  if (avatar.facialHair && avatar.facialHair !== 'none') layers.push({ id: 'facialHair', file: avatar.facialHair, className: `avatar-facial-hair-layer facial-hair-${avatar.facialHair} hair-tone-${avatar.hairColor}` });
  if (avatar.facialHair === 'wizard-ring-beard' && avatar.hairColor !== 'brown') {
    layers.push({ id: 'beard-rings', file: avatar.facialHair, className: 'avatar-facial-hair-layer facial-hair-wizard-ring-beard wizard-beard-rings' });
  }
  if (avatar.face && avatar.face !== 'none') layers.push({ id: 'face', file: avatar.face, className: `avatar-face-layer face-${avatar.face}` });
  if (avatar.head !== 'none') layers.push({ id: 'head', file: headFile, className: `avatar-head-layer head-${avatar.head}`, ...(avatar.head === 'crown' || avatar.head === 'headphones' ? { mask: `${avatar.head}-front` as 'crown-front' | 'headphones-front' } : {}) });
  return layers;
}

export function equipmentImage(slot: EquipmentSlot, id: string): { file: string; className: string } | null {
  if (id === 'none' || slot === 'background') return null;
  if (slot === 'shirt') return { file: clothing.has(id) ? id : 'shirt-mint', className: `sample-shirt sample-${id} shirt-tone-${id}` };
  if (slot === 'extra') return { file: extraFile(id), className: `sample-extra sample-${id} extra-tone-${id}` };
  if (slot === 'face') return { file: id, className: `sample-face sample-${id}` };
  if (slot === 'facialHair') return { file: id, className: 'sample-moustache' };
  return { file: id === 'headphones' ? 'headphones-perspective-v3' : id, className: `sample-head sample-${id}` };
}
