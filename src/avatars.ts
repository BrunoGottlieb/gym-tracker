import { levelProgress, personalXP, sessionCoinXP, xpStartAt } from './gamification';
import type { AppState, RoutinePlan, Session } from './types';

export const hairstyles = [
  { id: 'wavy', name: 'Ondulado' }, { id: 'short', name: 'Curto' },
  { id: 'curly', name: 'Cacheado' }, { id: 'quiff', name: 'Topete' },
  { id: 'side-part', name: 'De lado' }, { id: 'buzz', name: 'Raspado' },
  { id: 'afro', name: 'Afro' }, { id: 'bob', name: 'Chanel' },
  { id: 'long', name: 'Comprido' }, { id: 'bun', name: 'Coque' },
  { id: 'ponytail', name: 'Rabo de cavalo' }, { id: 'bald', name: 'Sem cabelo' },
  { id: 'cornrows', name: 'Tranças nagô' },
  { id: 'long-straight', name: 'Longo liso' },
  { id: 'long-curly', name: 'Longo cacheado' },
  { id: 'short-white-streak', name: 'Ondulado com mecha branca' },
  { id: 'long-topknot', name: 'Longo com coque' },
  { id: 'punk-mohawk', name: 'Moicano punk' },
  { id: 'retro-pompadour', name: 'Pompadour retrô' },
  { id: 'high-pigtails', name: 'Duas marias-chiquinhas altas' },
  { id: 'thick-side-braid', name: 'Trança lateral grossa' },
] as const;
export const hairColors = [
  { id: 'brown', name: 'Castanho', color: '#4A3029' }, { id: 'black', name: 'Preto', color: '#24232B' },
  { id: 'chestnut', name: 'Avelã', color: '#805137' }, { id: 'blond', name: 'Loiro', color: '#D9AC5B' },
  { id: 'red', name: 'Ruivo', color: '#B85D36' }, { id: 'silver', name: 'Prateado', color: '#A8ADBF' },
] as const;
export const skinTones = [
  { id: 'peach', name: 'Pele clara', color: '#F6C5A0' }, { id: 'warm', name: 'Pele dourada', color: '#DDA474' },
  { id: 'tan', name: 'Pele bronzeada', color: '#BE8059' }, { id: 'brown', name: 'Pele morena', color: '#9A6144' },
  { id: 'deep', name: 'Pele escura', color: '#714731' }, { id: 'rose', name: 'Pele rosada', color: '#E7B7A6' },
] as const;
export const avatarEquipment = {
  head: [
    { id: 'none', name: 'Sem acessório', level: 1, price: 0, color: '#DCE3F4' },
    { id: 'headband', name: 'Faixa esportiva', level: 1, price: 4, color: '#FF947D' },
    { id: 'visor', name: 'Viseira menta', level: 3, price: 13, color: '#80DDBB' },
    { id: 'cap', name: 'Boné azul', level: 5, price: 3, color: '#6085F5' },
    { id: 'headphones', name: 'Fones dourados', level: 10, price: 65, color: '#F6C65F' },
    { id: 'top-hat', name: 'Cartola', level: 16, price: 105, color: '#413252' },
    { id: 'crown', name: 'Coroa dourada', level: 24, price: 175, color: '#EAC36A' },
    { id: 'bunny-ears', name: 'Orelhas de coelho', level: 8, price: 45, color: '#F5D6DF' },
    { id: 'cowboy-hat', name: 'Chapéu de cowboy', level: 20, price: 135, color: '#B47A47' },
    { id: 'beanie', name: 'Gorro de lã', level: 5, price: 70, color: '#247F85' },
    { id: 'wizard-hat', name: 'Chapéu de mago', level: 18, price: 120, color: '#8756BD' },
    { id: 'knight-helmet', name: 'Capacete de cavaleiro', level: 22, price: 145, color: '#B8C4D3' },
    { id: 'trail-bandana', name: 'Bandana de trilha', level: 5, price: 35, color: '#697B51' },
    { id: 'astronaut-helmet', name: 'Capacete de astronauta', level: 22, price: 165, color: '#E7E9EA' },
    { id: 'snow-pom-hat', name: 'Gorro de neve com pompons', level: 12, price: 90, color: '#E8EDF4' },
    { id: 'french-beret', name: 'Boina francesa', level: 8, price: 45, color: '#853E53' },
    { id: 'bucket-hat', name: 'Chapéu de pescador', level: 10, price: 55, color: '#727D4C' },
    { id: 'pirate-hat', name: 'Chapéu de pirata', level: 16, price: 105, color: '#382C31' },
    { id: 'chef-hat', name: 'Chapéu de chef', level: 9, price: 55, color: '#EFEDE7' },
    { id: 'grand-wizard-hat', name: 'Chapéu grande de mago', level: 22, price: 140, color: '#3E4C84' },
    { id: 'sailor-hat', name: 'Chapéu de marinheiro', level: 8, price: 50, color: '#E6EDF7' },
    { id: 'jester-hat', name: 'Chapéu de bobo da corte', level: 17, price: 110, color: '#8B60BA' },
    { id: 'engineer-cap', name: 'Boné de maquinista', level: 8, price: 45, color: '#6F86A7' },
    { id: 'detective-hat', name: 'Chapéu de detetive', level: 12, price: 75, color: '#8C623F' },
    { id: 'firefighter-helmet', name: 'Capacete de bombeiro', level: 14, price: 100, color: '#BC3A38' },
    { id: 'beekeeper-hat', name: 'Chapéu de apicultor', level: 12, price: 90, color: '#EEE3C6' },
    { id: 'santa-hat', name: 'Gorro de Natal', level: 1, price: 60, color: '#C83E4B' },
    { id: 'explorer-hat', name: 'Chapéu de explorador', level: 12, price: 95, color: '#AD8958' },
    { id: 'viking-helmet', name: 'Elmo viking', level: 15, price: 120, color: '#727881' },
    { id: 'military-beret', name: 'Boina militar', level: 9, price: 65, color: '#586144' },
  ],
  face: [
    { id: 'none', name: 'Sem acessório no rosto', level: 1, price: 0, color: '#DCE3F4' },
    { id: 'sunglasses', name: 'Óculos escuros', level: 6, price: 90, color: '#303747' },
    { id: 'eyepatch', name: 'Tapa-olho', level: 8, price: 35, color: '#303747' },
    { id: 'star-glasses', name: 'Óculos de estrela', level: 14, price: 70, color: '#F6C65F' },
    { id: 'monocle', name: 'Monóculo dourado', level: 17, price: 50, color: '#EAC36A' },
    { id: 'scar', name: 'Cicatriz', level: 7, price: 15, color: '#B77E70' },
    { id: 'deal-with-it', name: 'Óculos Turn Down for What', level: 13, price: 100, color: '#303747' },
    { id: 'earrings', name: 'Brincos de argola', level: 5, price: 20, color: '#EAC36A' },
    { id: 'aviator-glasses', name: 'Óculos de aviador', level: 14, price: 95, color: '#D9B66A' },
    { id: 'ski-goggles', name: 'Óculos de ski', level: 19, price: 130, color: '#6EA9E5' },
    { id: 'war-paint', name: 'Pintura de guerra', level: 8, price: 40, color: '#383D47' },
    { id: 'round-glasses', name: 'Óculos redondos de grau', level: 10, price: 60, color: '#69513B' },
    { id: 'heart-glasses', name: 'Óculos de coração', level: 10, price: 60, color: '#D8557C' },
    { id: 'septum-ring', name: 'Piercing no septo', level: 5, price: 25, color: '#A5ABBC' },
    { id: 'nose-bandage', name: 'Curativo no nariz', level: 3, price: 12, color: '#E4C3A3' },
    { id: 'snorkel-mask', name: 'Máscara de mergulho com snorkel', level: 15, price: 95, color: '#48AEBA' },
    { id: 'venetian-mask', name: 'Máscara de baile veneziana', level: 17, price: 100, color: '#8B354C' },
    { id: 'cat-eye-glasses', name: 'Óculos gatinho', level: 10, price: 60, color: '#57354E' },
    { id: 'cinema-3d', name: 'Óculos 3D de cinema', level: 7, price: 35, color: '#D55C68' },
    { id: 'lab-goggles', name: 'Óculos de laboratório', level: 10, price: 55, color: '#8BC4DF' },
    { id: 'ninja-mask', name: 'Máscara ninja', level: 15, price: 85, color: '#303342' },
    { id: 'jason-mask', name: 'Máscara do Jason', level: 18, price: 110, color: '#D7C8AC' },
    { id: 'green-mask', name: 'Máscara do Máskara', level: 20, price: 125, color: '#66AA4B' },
    { id: 'hex-glasses', name: 'Óculos hexagonais', level: 10, price: 35, color: '#D6B467' },
  ],
  facialHair: [
    { id: 'none', name: 'Sem bigode', level: 1, price: 0, color: '#DCE3F4' },
    { id: 'moustache', name: 'Bigode clássico', level: 4, price: 7, color: '#4A3029' },
    { id: 'handlebar', name: 'Bigode de respeito', level: 12, price: 55, color: '#4A3029' },
    { id: 'short-beard', name: 'Barba curta', level: 6, price: 20, color: '#4A3029' },
    { id: 'long-beard', name: 'Barba cheia', level: 15, price: 60, color: '#4A3029' },
    { id: 'viking-beard', name: 'Barba viking com trança', level: 18, price: 105, color: '#4A3029' },
    { id: 'chin-tuft', name: 'Barbicha', level: 3, price: 15, color: '#4A3029' },
    { id: 'braided-goatee', name: 'Cavanhaque com trança', level: 17, price: 95, color: '#4A3029' },
    { id: 'heisenberg-goatee', name: 'Cavanhaque Heisenberg', level: 12, price: 75, color: '#4A3029' },
    { id: 'wizard-ring-beard', name: 'Barba de mago com duas argolas', level: 20, price: 125, color: '#4A3029' },
    { id: 'dali-moustache', name: 'Bigode estilo Dalí', level: 8, price: 45, color: '#4A3029' },
    { id: 'ducktail-beard', name: 'Barba pontuda estilo ducktail', level: 13, price: 80, color: '#4A3029' },
    { id: 'beard-stubble', name: 'Barba por fazer', level: 4, price: 15, color: '#4A3029' },
    { id: 'imperial-beard', name: 'Barba imperial', level: 15, price: 85, color: '#4A3029' },
    { id: 'wide-sideburns', name: 'Costeletas largas', level: 9, price: 45, color: '#4A3029' },
    { id: 'lumberjack-beard', name: 'Barba lenhador', level: 11, price: 75, color: '#604337' },
    { id: 'walrus-moustache', name: 'Bigode grosso morsa', level: 8, price: 45, color: '#614130' },
    { id: 'horseshoe-moustache', name: 'Bigode ferradura', level: 9, price: 55, color: '#52352A' },
  ],
  shirt: [
    { id: 'blue', name: 'Regata azul', level: 1, price: 0, color: '#5277EC' },
    { id: 'coral', name: 'Regata coral', level: 1, price: 0, color: '#F5907D' },
    { id: 'mint', name: 'Regata menta', level: 1, price: 0, color: '#7DCEB7' },
    { id: 'violet', name: 'Regata lavanda', level: 5, price: 17, color: '#B6A0EA' },
    { id: 'gold', name: 'Regata dourada', level: 6, price: 40, color: '#EAC36A' },
    { id: 'hoodie', name: 'Moletom lavanda', level: 12, price: 65, color: '#A393D4' },
    { id: 'skull-tee', name: 'Camiseta de caveira', level: 9, price: 50, color: '#303747' },
    { id: 'leather-jacket', name: 'Jaqueta de couro', level: 18, price: 120, color: '#303747' },
    { id: 'poncho', name: 'Poncho peruano', level: 21, price: 140, color: '#B65B44' },
    { id: 'plaid-shirt', name: 'Camisa xadrez aberta', level: 10, price: 100, color: '#BF4C4B' },
    { id: 'varsity-jacket', name: 'Jaqueta universitária', level: 16, price: 100, color: '#364767' },
    { id: 'hawaiian-shirt', name: 'Camisa havaiana', level: 12, price: 100, color: '#24858C' },
    { id: 'formal-suit', name: 'Terno', level: 18, price: 160, color: '#353744' },
    { id: 'explorer-vest', name: 'Colete de explorador', level: 12, price: 95, color: '#AF8B59' },
    { id: 'retro-tee', name: 'Camiseta retrô', level: 8, price: 65, color: '#AB565D' },
    { id: 'basketball-jersey', name: 'Regata de basquete nº 23', level: 10, price: 75, color: '#B44E3C' },
    { id: 'mechanic-coveralls', name: 'Macacão de mecânico', level: 16, price: 115, color: '#3C4A69' },
    { id: 'beach-shirt', name: 'Camisa de praia', level: 12, price: 100, color: '#A7C8DA' },
    { id: 'astronaut-suit', name: 'Macacão de astronauta', level: 23, price: 170, color: '#E7E8EE' },
    { id: 'jiu-jitsu-gi', name: 'Kimono de jiu-jítsu', level: 15, price: 115, color: '#385C9D' },
    { id: 'adventurer-cape', name: 'Capa curta de aventureiro', level: 17, price: 120, color: '#536846' },
    { id: 'aviator-jacket', name: 'Jaqueta de piloto com gola de lã', level: 20, price: 145, color: '#8C563B' },
    { id: 'lightning-band-tee', name: 'Camiseta de banda com raio', level: 10, price: 70, color: '#3B3440' },
    { id: 'chef-apron', name: 'Avental de chef sobre camiseta', level: 13, price: 90, color: '#32636A' },
    { id: 'samurai-armor', name: 'Armadura samurai', level: 24, price: 130, color: '#8D343C' },
    { id: 'detective-coat', name: 'Casaco de detetive', level: 17, price: 120, color: '#B99165' },
    { id: 'baseball-uniform', name: 'Uniforme de beisebol', level: 12, price: 80, color: '#E4D9C6' },
    { id: 'wizard-robe', name: 'Manto de mago', level: 19, price: 140, color: '#54417D' },
    { id: 'yellow-raincoat', name: 'Jaqueta de chuva amarela', level: 12, price: 85, color: '#EFB841' },
    { id: 'matrix-coat', name: 'Sobretudo estilo Matrix', level: 20, price: 150, color: '#292B31' },
  ],
  extra: [
    { id: 'none', name: 'Sem extra', level: 1, price: 0, color: '#DCE3F4' },
    { id: 'wristbands', name: 'Munhequeiras menta', level: 2, price: 3, color: '#80DDBB' },
    { id: 'goldbands', name: 'Munhequeiras douradas', level: 7, price: 30, color: '#F6C65F' },
    { id: 'medal', name: 'Medalha de campeão', level: 6, price: 35, color: '#EAC36A' },
    { id: 'watch', name: 'Relógio esportivo', level: 11, price: 55, color: '#5377DC' },
    { id: 'necktie', name: 'Gravata tradicional', level: 8, price: 25, color: '#304467' },
    { id: 'bow-tie', name: 'Gravata borboleta', level: 14, price: 45, color: '#EC796B' },
    { id: 'silver-chain', name: 'Corrente prateada', level: 8, price: 40, color: '#A5ABBC' },
    { id: 'shoulder-towel', name: 'Toalha no ombro', level: 4, price: 25, color: '#EEE8DD' },
    { id: 'striped-scarf', name: 'Cachecol listrado', level: 10, price: 55, color: '#527D7E' },
    { id: 'crossbody-bag', name: 'Pochete transversal', level: 10, price: 60, color: '#B65E42' },
    { id: 'trail-backpack', name: 'Mochila de trilha', level: 14, price: 95, color: '#757F56' },
    { id: 'coach-whistle', name: 'Cordão com apito de treinador', level: 6, price: 30, color: '#AEBBC8' },
    { id: 'neck-kerchief', name: 'Bandana no pescoço', level: 8, price: 40, color: '#A44D3E' },
    { id: 'crossbody-canteen', name: 'Cantil com alça transversal', level: 11, price: 65, color: '#6D794E' },
    { id: 'neck-camera', name: 'Câmera pendurada no pescoço', level: 12, price: 75, color: '#7CA5A0' },
    { id: 'gym-gloves', name: 'Luvas de musculação', level: 6, price: 35, color: '#424C64' },
    { id: 'champion-sash', name: 'Faixa de campeão diagonal', level: 17, price: 95, color: '#4B62B2' },
    { id: 'lifting-belt', name: 'Cinto de levantamento de peso', level: 9, price: 60, color: '#514038' },
    { id: 'gym-id-badge', name: 'Crachá da academia', level: 4, price: 25, color: '#398F88' },
    { id: 'captain-armband', name: 'Faixa de capitão no braço', level: 7, price: 40, color: '#E4B44B' },
  ],
  background: [
    { id: 'none', name: 'Fundo padrão', level: 1, price: 0, color: '#DBE6FF' },
    { id: 'pico-ao-amanhecer', name: 'Pico ao Amanhecer', level: 1, price: 60, color: '#B0A0DC' },
    { id: 'floresta-luminosa', name: 'Floresta Luminosa', level: 1, price: 75, color: '#568E70' },
    { id: 'fundo-do-mar', name: 'Fundo do Mar', level: 1, price: 80, color: '#48A9A6' },
    { id: 'estufa-na-chuva', name: 'Estufa na Chuva', level: 1, price: 80, color: '#608E77' },
    { id: 'jardim-de-outono', name: 'Jardim de Outono', level: 1, price: 85, color: '#C47A43' },
    { id: 'praia-dourada', name: 'Praia Dourada', level: 1, price: 90, color: '#E5AC7D' },
    { id: 'vale-nevado', name: 'Vale Nevado', level: 1, price: 95, color: '#8BB8D8' },
    { id: 'dojo-ao-entardecer', name: 'Dojo ao Entardecer', level: 1, price: 100, color: '#BD855A' },
    { id: 'fliperama', name: 'Fliperama', level: 1, price: 100, color: '#9168BB' },
    { id: 'academia-retro', name: 'Academia Retrô', level: 1, price: 105, color: '#A87156' },
    { id: 'pista-iluminada', name: 'Pista Iluminada', level: 1, price: 105, color: '#777FAF' },
    { id: 'noite-estrelada', name: 'Noite Estrelada', level: 1, price: 110, color: '#414373' },
    { id: 'metro-abandonado', name: 'Metrô Abandonado', level: 1, price: 110, color: '#598372' },
    { id: 'terraco-da-cidade', name: 'Terraço da Cidade', level: 1, price: 115, color: '#787BA7' },
    { id: 'biblioteca-aconchegante', name: 'Biblioteca Aconchegante', level: 1, price: 120, color: '#887455' },
    { id: 'oficina-steampunk', name: 'Oficina Steampunk', level: 1, price: 120, color: '#A77645' },
    { id: 'orbita-lunar', name: 'Órbita Lunar', level: 1, price: 125, color: '#8273B9' },
    { id: 'aurora-boreal', name: 'Aurora Boreal', level: 1, price: 130, color: '#427C83' },
    { id: 'castelo-medieval', name: 'Castelo Medieval', level: 1, price: 135, color: '#A99171' },
    { id: 'cidade-futurista', name: 'Cidade Futurista', level: 1, price: 145, color: '#6557A6' },
    { id: 'santuario-flutuante', name: 'Santuário Flutuante', level: 1, price: 145, color: '#BC9FD3' },
    { id: 'praca-de-calistenia', name: 'Praça de Calistenia', level: 1, price: 110, color: '#A87380' },
    { id: 'espaco-sideral', name: 'Espaço Sideral', level: 1, price: 140, color: '#44307C' },
  ],
} as const;
export type EquipmentSlot = keyof typeof avatarEquipment;
export const MAX_AVATAR_LEVEL = Math.max(...Object.values(avatarEquipment).flatMap(items => items.map(item => item.level)));
export interface AvatarConfig {
  hair: typeof hairstyles[number]['id'];
  hairColor: typeof hairColors[number]['id'];
  skin: typeof skinTones[number]['id'];
  head: typeof avatarEquipment.head[number]['id'];
  face?: typeof avatarEquipment.face[number]['id'];
  facialHair?: typeof avatarEquipment.facialHair[number]['id'];
  shirt: typeof avatarEquipment.shirt[number]['id'];
  extra: typeof avatarEquipment.extra[number]['id'];
  background?: typeof avatarEquipment.background[number]['id'];
}
export const defaultAvatars: Record<RoutinePlan, AvatarConfig> = {
  original: { hair: 'wavy', hairColor: 'brown', skin: 'peach', head: 'none', shirt: 'blue', extra: 'none' },
  sheet: { hair: 'curly', hairColor: 'black', skin: 'brown', head: 'none', shirt: 'coral', extra: 'none' },
  ivan: { hair: 'short', hairColor: 'chestnut', skin: 'warm', head: 'none', shirt: 'mint', extra: 'none' },
};
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export function validAvatar(value: unknown): value is AvatarConfig {
  if (!record(value)) return false;
  return hairstyles.some(item => item.id === value.hair) && hairColors.some(item => item.id === value.hairColor) && skinTones.some(item => item.id === value.skin) &&
    (Object.keys(avatarEquipment) as EquipmentSlot[]).every(slot =>
      ((slot === 'face' || slot === 'facialHair' || slot === 'background') && value[slot] === undefined) || avatarEquipment[slot].some(item => item.id === value[slot]));
}
export function validAvatarProfiles(value: unknown) {
  return value === undefined || (record(value) && Object.entries(value).every(([person, avatar]) => Object.hasOwn(defaultAvatars, person) && validAvatar(avatar)));
}
export function unlockedAvatar(config: AvatarConfig, level: number): AvatarConfig {
  const avatar = { ...config };
  for (const slot of Object.keys(avatarEquipment) as EquipmentSlot[]) {
    const item = avatarEquipment[slot].find(item => item.id === (avatar[slot] ?? 'none'));
    if (!item || item.level > level) Object.assign(avatar, { [slot]: slot === 'shirt' ? 'blue' : 'none' });
  }
  return avatar;
}
export function profileAvatar(state: AppState, person = state.selectedPlan ?? 'original') {
  const avatar = { ...(state.avatars?.[person] ?? defaultAvatars[person]) };
  const wallet = avatarWallet(state, person);
  for (const slot of Object.keys(avatarEquipment) as EquipmentSlot[]) {
    if (!ownsEquipment(wallet, slot, avatar[slot] ?? 'none')) Object.assign(avatar, { [slot]: slot === 'shirt' ? 'blue' : 'none' });
  }
  return avatar;
}
export function updateAvatar(state: AppState, patch: Partial<AvatarConfig>): AppState {
  const person = state.selectedPlan ?? 'original';
  if (Object.keys(patch).some(key => !Object.hasOwn(defaultAvatars.original, key) && !Object.hasOwn(avatarEquipment, key))) return state;
  const avatar = { ...profileAvatar(state, person), ...patch };
  if (!validAvatar(avatar)) return state;
  const wallet = avatarWallet(state, person);
  if ((Object.keys(avatarEquipment) as EquipmentSlot[]).some(slot => !ownsEquipment(wallet, slot, avatar[slot] ?? 'none'))) return state;
  return { ...state, avatars: { ...state.avatars, [person]: avatar }, avatarChangedAt: { ...state.avatarChangedAt, [person]: Date.now() } };
}

export interface RouletteHistoryEntry { at: number; bet: string; number: number; stake: number; payout: number }

export interface AvatarWallet {
  // Frozen awards keep history edits/deletions from minting or reclaiming coins.
  awards: Record<string, number>;
  purchases: Record<string, number>;
  gifts: string[];
  rouletteNet?: number;
  rouletteHistory?: RouletteHistoryEntry[];
}
export const COIN_XP = 10;
export const equipmentKey = (slot: EquipmentSlot, id: string) => `${slot}:${id}`;
export const equipmentItem = (slot: EquipmentSlot, id: string) => avatarEquipment[slot].find(item => item.id === id);
const shopMonth = new Intl.DateTimeFormat('pt-BR', { month: '2-digit', timeZone: 'America/Sao_Paulo' });
export const equipmentPrice = (item: { id: string; price: number }, now = Date.now()) =>
  item.id === 'santa-hat' && shopMonth.format(now) === '12' ? 0 : item.price;
export function avatarWallet(state: AppState, person = state.selectedPlan ?? 'original'): AvatarWallet {
  if (state.avatarWallets?.[person]) return state.avatarWallets[person];
  const awards: Record<string, number> = {};
  for (const session of state.history) if ((session.person ?? 'original') === person && session.finishedAt !== undefined && session.finishedAt >= xpStartAt(person) && !Object.hasOwn(awards, session.id)) awards[session.id] = Math.floor(sessionCoinXP(session) / COIN_XP);
  // Retain the outfit already legitimately equipped before the coin shop.
  const legacy = unlockedAvatar(state.avatars?.[person] ?? defaultAvatars[person], levelProgress(personalXP(state.history, person)).level);
  const gifts = (Object.keys(avatarEquipment) as EquipmentSlot[]).filter(slot => slot !== 'background' && (equipmentItem(slot, legacy[slot] ?? 'none')?.price ?? 0) > 0).map(slot => equipmentKey(slot, legacy[slot]!));
  return { awards, purchases: {}, gifts };
}
export const walletBalance = (wallet: AvatarWallet) => Object.values(wallet.awards).reduce((a, b) => a + b, 0) - Object.values(wallet.purchases).reduce((a, b) => a + b, 0) + (wallet.rouletteNet ?? 0);
export function ownsEquipment(wallet: AvatarWallet, slot: EquipmentSlot, id: string) {
  const item = equipmentItem(slot, id), key = equipmentKey(slot, id);
  return !!item && (item.price === 0 || Object.hasOwn(wallet.purchases, key) || wallet.gifts.includes(key));
}
export function outfitCart(wallet: AvatarWallet, avatar: AvatarConfig, now = Date.now()) {
  return (Object.keys(avatarEquipment) as EquipmentSlot[]).flatMap(slot => {
    const item = equipmentItem(slot, avatar[slot] ?? 'none');
    return item && !ownsEquipment(wallet, slot, item.id) ? [{ ...item, price: equipmentPrice(item, now), slot, key: equipmentKey(slot, item.id) }] : [];
  });
}
export function buyAvatarOutfit(state: AppState, patch: Partial<AvatarConfig>, { now = Date.now(), maxCost = Infinity } = {}): AppState {
  if (Object.keys(patch).some(key => !Object.hasOwn(defaultAvatars.original, key) && !Object.hasOwn(avatarEquipment, key))) return state;
  const person = state.selectedPlan ?? 'original';
  const avatar = { ...profileAvatar(state), ...patch };
  if (!validAvatar(avatar)) return state;
  const wallet = avatarWallet(state), cart = outfitCart(wallet, avatar, now);
  if (cart.reduce((sum, item) => sum + item.price, 0) > Math.min(maxCost, walletBalance(wallet))) return state;
  const purchases = { ...wallet.purchases, ...Object.fromEntries(cart.map(item => [item.key, item.price])) };
  return { ...state, avatars: { ...state.avatars, [person]: avatar }, avatarChangedAt: { ...state.avatarChangedAt, [person]: now }, avatarWallets: { ...state.avatarWallets, [person]: { ...wallet, purchases } } };
}
export function awardWorkoutCoins(state: AppState, session: Session): AppState['avatarWallets'] {
  const person = session.person ?? 'original', wallet = avatarWallet(state, person);
  const coins = session.finishedAt !== undefined && session.finishedAt >= xpStartAt(person) ? Math.floor(sessionCoinXP(session) / COIN_XP) : 0;
  return { ...state.avatarWallets, [person]: { ...wallet, awards: { ...wallet.awards, [session.id]: wallet.awards[session.id] ?? coins } } };
}
export function validAvatarWallets(value: unknown) {
  const amount = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 100000000;
  const validRouletteHistory = (history: unknown) => history === undefined || (Array.isArray(history) && history.every(entry =>
    record(entry) && typeof entry.at === 'number' && Number.isSafeInteger(entry.at) && entry.at > 0 && entry.at <= 8.64e15 &&
    typeof entry.bet === 'string' && entry.bet.length > 0 && entry.bet.length <= 100 &&
    typeof entry.number === 'number' && amount(entry.number) && entry.number <= 36 &&
    typeof entry.stake === 'number' && amount(entry.stake) && entry.stake > 0 && amount(entry.payout)));
  const knownKey = (key: string) => (Object.keys(avatarEquipment) as EquipmentSlot[]).some(slot => avatarEquipment[slot].some(item => equipmentKey(slot, item.id) === key));
  return value === undefined || (record(value) && Object.entries(value).every(([person, wallet]) => Object.hasOwn(defaultAvatars, person) && record(wallet) && record(wallet.awards) && Object.keys(wallet.awards).length <= 10000 && Object.entries(wallet.awards).every(([id, n]) => id.length > 0 && id.length <= 160 && amount(n)) && record(wallet.purchases) && Object.entries(wallet.purchases).every(([key, n]) => knownKey(key) && amount(n)) && Array.isArray(wallet.gifts) && wallet.gifts.every(key => typeof key === 'string' && knownKey(key)) && new Set(wallet.gifts).size === wallet.gifts.length && (wallet.rouletteNet === undefined || (typeof wallet.rouletteNet === 'number' && amount(Math.abs(wallet.rouletteNet)))) && validRouletteHistory(wallet.rouletteHistory) && walletBalance(wallet as unknown as AvatarWallet) >= 0));
}

export interface TeamProfile { person: RoutinePlan; avatar: AvatarConfig; xp: number; updatedAt?: string; title?: import('./profileTitles').ProfileTitleId }
export function validTeamProfile(value: unknown): value is TeamProfile {
  return record(value) && typeof value.person === 'string' && Object.hasOwn(defaultAvatars, value.person) && validAvatar(value.avatar) && typeof value.xp === 'number' && Number.isSafeInteger(value.xp) && value.xp >= 0 && (value.updatedAt === undefined || (typeof value.updatedAt === 'string' && Number.isFinite(Date.parse(value.updatedAt))));
}
