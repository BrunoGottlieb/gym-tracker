import { avatarBackgroundAsset } from './avatarImages';
import type { AvatarConfig } from './avatars';
import type { weeklyReview } from './weeklyReviewStats';

const svgNS = 'http://www.w3.org/2000/svg';
const size = 1254;
const pt = new Intl.NumberFormat('pt-BR');
type Review = ReturnType<typeof weeklyReview>;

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

export async function createWeeklyCard({ avatarElement, background, name, date, review }: {
  avatarElement: HTMLElement; background: AvatarConfig['background']; name: string; date: string; review: Review;
}) {
  const backgroundUrl = avatarBackgroundAsset(background);
  const [avatar, backdrop] = await Promise.all([avatarBitmap(avatarElement), backgroundUrl ? bitmap(backgroundUrl) : undefined]);
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1120;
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
  const bg = ctx.createLinearGradient(0, 0, 900, 1120);
  bg.addColorStop(0, '#131e42'); bg.addColorStop(1, '#252b62');
  rect(0, 0, 900, 1120, 0, bg);
  label('GYM TRACKER', 48, 66, 'bold 26px Arial', '#a7bdff');
  label(`Semana de ${name}`, 46, 136, 'bold 64px Arial', '#ffffff', 810);
  label(date, 48, 184, '29px Arial', '#d3ddff', 810);

  const hero = ctx.createLinearGradient(48, 220, 850, 600);
  hero.addColorStop(0, '#aebcfa'); hero.addColorStop(1, '#e8ddfc');
  rect(48, 220, 804, 390, 30, hero);
  ctx.save();
  ctx.clip();
  if (backdrop) {
    const cut = backdrop.height * 390 / 804;
    ctx.drawImage(backdrop, 0, (backdrop.height - cut) * .35, backdrop.width, cut, 48, 220, 804, 390);
  }
  ctx.drawImage(avatar, 128, 190, 644, 644);
  ctx.restore();

  const numbers = [
    [review.sessions.length, review.sessions.length === 1 ? 'treino' : 'treinos'],
    [review.sets, review.sets === 1 ? 'série feita' : 'séries feitas'],
    [review.records.length, review.records.length === 1 ? 'recorde' : 'recordes'],
  ] as const;
  numbers.forEach(([value, title], index) => {
    const x = 48 + index * 272;
    rect(x, 635, 260, 128, 24, '#333e73');
    label(pt.format(value), x + 20, 696, 'bold 50px Arial', '#fff', 220);
    label(title, x + 20, 735, '27px Arial', '#d6dffe', 220);
  });
  label('Meta da semana', 48, 819, 'bold 30px Arial', '#fff');
  label(`${review.days} de ${review.target} dias`, 630, 819, '27px Arial', '#e0e8ff', 222);
  rect(48, 839, 804, 14, 7, '#445284');
  if (review.days) rect(48, 839, 804 * Math.min(review.days / review.target, 1), 14, 7, '#99b4ff');
  if (review.records.length) {
    label('Novas marcas', 48, 916, 'bold 30px Arial', '#fff');
    review.records.slice(0, 3).forEach((record, index) => {
      const y = 962 + index * 43;
      label(record.name, 48, y, '28px Arial', '#e0e8ff', 612);
      label(`${pt.format(record.value)} ${record.unit}`, 680, y, 'bold 28px Arial', '#fff', 171);
    });
  } else {
    label('Nenhum recorde registrado nesta semana.', 48, 923, '27px Arial', '#d3ddff', 804);
  }
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob); else reject(new Error('Falha ao exportar o PNG'));
  }, 'image/png'));
}
