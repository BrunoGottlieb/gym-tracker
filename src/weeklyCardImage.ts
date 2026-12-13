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

async function avatarBitmap(element: HTMLElement) {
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
  canvas.height = review ? (review.records.length ? 978 + Math.min(review.records.length, 3) * 40 : 910) : 784;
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
  const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  bg.addColorStop(0, '#f7f9ff'); bg.addColorStop(1, '#eaf0fb');
  rect(0, 0, canvas.width, canvas.height, 0, bg);
  rect(34, 34, 832, canvas.height - 68, 36, '#ffffff');
  rect(64, 64, 52, 8, 4, '#4969ee');
  label('GYM TRACKER', 64, 112, 'bold 22px Arial', '#73809b');
  label('review' in card ? `Semana de ${card.name}` : card.workout.session.workoutName, 64, 174, 'bold 48px Arial', '#202c49', 760);
  label(date, 64, 215, '24px Arial', '#7c89a2', 760);

  rect(64, 246, 772, 330, 28, '#edf2ff');
  ctx.save();
  ctx.clip();
  if (backdrop) {
    const scale = Math.max(772 / backdrop.naturalWidth, 330 / backdrop.naturalHeight);
    const width = backdrop.naturalWidth * scale;
    const height = backdrop.naturalHeight * scale;
    ctx.drawImage(backdrop, 64 - (width - 772) / 2, 246 - (height - 330) * .35, width, height);
  }
  ctx.drawImage(avatar, 190, 224, 520, 520);
  ctx.restore();

  const numbers = 'review' in card ? [
    [pt.format(card.review.sessions.length), card.review.sessions.length === 1 ? 'treino' : 'treinos'],
    [pt.format(card.review.sets), card.review.sets === 1 ? 'série feita' : 'séries feitas'],
    [pt.format(card.review.records.length), card.review.records.length === 1 ? 'recorde' : 'recordes'],
  ] : [
    [pt.format(card.workout.xp.sets), card.workout.xp.sets === 1 ? 'série feita' : 'séries feitas'],
    [`+${pt.format(card.workout.xp.xp)}`, 'XP'],
    [`+${pt.format(card.workout.coins)}`, card.workout.coins === 1 ? 'moeda' : 'moedas'],
  ];
  numbers.forEach(([value, title], index) => {
    const x = 64 + index * 260;
    rect(x, 604, 244, 116, 22, '#f5f7fc');
    label(value, x + 18, 658, 'bold 44px Arial', '#263657', 208);
    label(title, x + 18, 697, '21px Arial', '#78849c', 208);
  });
  if (review) {
    label('Meta da semana', 64, 780, 'bold 25px Arial', '#263657');
    ctx.textAlign = 'right';
    label(`${review.days} de ${review.target} dias`, 836, 780, '23px Arial', '#596987');
    ctx.textAlign = 'left';
    rect(64, 800, 772, 12, 6, '#e8edf6');
    if (review.days) rect(64, 800, 772 * Math.min(review.days / review.target, 1), 12, 6, '#4c70ef');
    if (review.records.length) {
      label('Novas marcas', 64, 870, 'bold 23px Arial', '#263657');
      review.records.slice(0, 3).forEach((record, index) => {
        const y = 912 + index * 40;
        label(record.name, 64, y, '21px Arial', '#78849c', 550);
        ctx.textAlign = 'right';
        label(`${pt.format(record.value)} ${record.unit}`, 836, y, 'bold 21px Arial', '#263657');
        ctx.textAlign = 'left';
      });
    }
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob); else reject(new Error('Falha ao exportar o PNG'));
  }, 'image/png'));
}
