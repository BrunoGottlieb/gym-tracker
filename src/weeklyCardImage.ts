import { avatarBackgroundAsset } from './avatarImages';
import type { AvatarConfig } from './avatars';
import type { WorkoutResult } from './gamification';
import type { weeklyReview } from './weeklyReviewStats';

const svgNS = 'http://www.w3.org/2000/svg';
const size = 1254;
const pt = new Intl.NumberFormat('pt-BR');
type Review = ReturnType<typeof weeklyReview>;
export type ShareCard = { review: Review; name: string } | { workout: WorkoutResult };

async function bitmap(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

export async function avatarBitmap(element: HTMLElement) {
  const composition = element.querySelector('.avatar-composition');
  if (!composition) throw new Error('Avatar indisponível');
  const layers = [...composition.children].map(original => ({ original, style: getComputedStyle(original) }))
    .filter(({ style }) => style.display !== 'none' && style.visibility !== 'hidden')
    .sort((a, b) => (Number(a.style.zIndex) || 0) - (Number(b.style.zIndex) || 0));
  const files = new Map<string, Promise<string>>();
  const embeddedAsset = (url: string) => {
    if (!files.has(url)) files.set(url, bitmap(url).then(image => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Imagem indisponível');
      context.drawImage(image, 0, 0);
      return canvas.toDataURL('image/png');
    }));
    return files.get(url)!;
  };
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  const sprites = await Promise.all(layers.map(async ({ original, style }) => {
    const sprite = original instanceof HTMLImageElement ? document.createElementNS(svgNS, 'image') : original.cloneNode(true) as SVGElement;
    sprite.setAttribute('width', String(size));
    sprite.setAttribute('height', String(size));
    if (original instanceof HTMLImageElement) sprite.setAttribute('href', await embeddedAsset(original.src));
    else await Promise.all([...sprite.querySelectorAll('image[href]')].map(async image => {
      image.setAttribute('href', await embeddedAsset(image.getAttribute('href')!));
    }));
    // Preserve independent transformations, clipping, masks and tints used by the live avatar.
    for (const property of ['transform', 'transform-origin', 'clip-path', 'filter', 'opacity', 'mix-blend-mode']) {
      sprite.style.setProperty(property, style.getPropertyValue(property));
    }
    sprite.style.setProperty('transform-box', 'view-box');
    return sprite;
  }));
  svg.append(...sprites);
  return bitmap(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`);
}

export async function createShareCard({ avatarElement, background, date, card }: {
  avatarElement: HTMLElement; background: AvatarConfig['background']; date: string; card: ShareCard;
}) {
  const review = 'review' in card ? card.review : undefined;
  const backgroundUrl = avatarBackgroundAsset(background);
  const [avatar, backdrop] = await Promise.all([avatarBitmap(avatarElement), backgroundUrl ? bitmap(backgroundUrl) : undefined]);
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  const statsTop = 930;
  const records = review?.records.slice(0, 3) ?? [];
  canvas.height = review ? (records.length ? 1248 + records.length * 40 : 1240) : 1120;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível desenhar o cartão');
  const rect = (x: number, y: number, w: number, h: number, radius: number, fill: string | CanvasGradient) => {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill; ctx.fill();
  };
  const label = (value: string, x: number, y: number, font: string, color: string, width?: number) => {
    ctx.font = font;
    ctx.fillStyle = color;
    if (width && ctx.measureText(value).width > width) {
      const trimmed = [...value];
      while (trimmed.length && ctx.measureText(`${trimmed.join('')}…`).width > width) trimmed.pop();
      value = `${trimmed.join('')}…`;
    }
    ctx.fillText(value, x, y);
  };
  if (backdrop) {
    const scale = Math.max(canvas.width / backdrop.naturalWidth, canvas.height / backdrop.naturalHeight);
    const width = backdrop.naturalWidth * scale;
    const height = backdrop.naturalHeight * scale;
    ctx.drawImage(backdrop, (canvas.width - width) / 2, (canvas.height - height) * .4, width, height);
  } else {
    const glow = ctx.createRadialGradient(570, 390, 35, 460, 440, 800);
    glow.addColorStop(0, '#91bdb4');
    glow.addColorStop(.55, '#416d71');
    glow.addColorStop(1, '#183743');
    rect(0, 0, canvas.width, canvas.height, 0, glow);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, canvas.height);
  shade.addColorStop(0, '#101f2be8');
  shade.addColorStop(.24, '#101f2b99');
  shade.addColorStop(.42, '#101f2b00');
  shade.addColorStop(.66, '#101f2b00');
  shade.addColorStop(1, '#101f2bc7');
  rect(0, 0, canvas.width, canvas.height, 0, shade);

  ctx.drawImage(avatar, review ? 54 : 96, 185, 792, 792);
  const white = '#fbfcf7';
  const soft = '#e1ebe7';
  const accent = '#c9e5aa';
  rect(55, 52, 44, 7, 4, accent);
  label('GYM TRACKER', 114, 64, 'bold 22px Arial', soft);
  label(date, 55, 120, '24px Arial', soft);
  label('review' in card ? `Semana de ${card.name}` : card.workout.session.workoutName, 51, 200, 'bold 72px Georgia, serif', white, 794);

  const numbers = 'review' in card ? [
    [pt.format(card.review.sessions.length), card.review.sessions.length === 1 ? 'treino' : 'treinos'],
    [pt.format(card.review.sets), card.review.sets === 1 ? 'série feita' : 'séries feitas'],
    [pt.format(card.review.records.length), card.review.records.length === 1 ? 'recorde' : 'recordes'],
  ] : [
    [pt.format(card.workout.xp.sets), card.workout.xp.sets === 1 ? 'série feita' : 'séries feitas'],
    [`+${pt.format(card.workout.xp.xp)}`, 'XP'],
    [`+${pt.format(card.workout.coins)}`, card.workout.coins === 1 ? 'moeda' : 'moedas'],
  ];
  rect(48, statsTop, 804, canvas.height - statsTop - 44, 27, '#12252eea');
  numbers.forEach(([value, title], index) => {
    const x = 80 + index * 258;
    if (index) rect(x - 24, statsTop + 31, 2, 72, 1, '#c9e5aa70');
    label(value, x, statsTop + 66, 'bold 47px Arial', white, 215);
    label(title, x, statsTop + 103, '23px Arial', soft, 215);
  });
  if (review) {
    const goalY = statsTop + 171;
    label('Meta da semana', 80, goalY, 'bold 25px Arial', white);
    ctx.textAlign = 'right';
    label(`${review.days} de ${review.target} dias`, 820, goalY, '23px Arial', soft);
    ctx.textAlign = 'left';
    rect(80, goalY + 20, 740, 10, 5, '#ffffff38');
    if (review.days) rect(80, goalY + 20, 740 * Math.min(review.days / review.target, 1), 10, 5, accent);
    if (records.length) {
      label('Novas marcas', 80, goalY + 90, 'bold 23px Arial', white);
      records.forEach((record, index) => {
        const y = goalY + 128 + index * 40;
        label(record.name, 80, y, '21px Arial', soft, 550);
        ctx.textAlign = 'right';
        label(`${pt.format(record.value)} ${record.unit}`, 820, y, 'bold 21px Arial', white);
        ctx.textAlign = 'left';
      });
    }
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob); else reject(new Error('Falha ao exportar o PNG'));
  }, 'image/png'));
}
