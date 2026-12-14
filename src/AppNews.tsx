import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Award, Check, Sparkles, X } from 'lucide-react';
import { EquipmentArt } from './AvatarProfile';
import { avatarBackgroundAsset } from './avatarImages';
import { avatarEquipment, type AvatarConfig, type EquipmentSlot } from './avatars';
import { profileTitles } from './profileTitles';
import { auraRewards } from './gamification';
import './appNews.css';

// Keep IDs stable across releases. Add a page with a new ID for each announcement.
export const newsPages = [
  { id: 'avatar-backgrounds', title: 'Um cenário pro teu avatar', description: 'Experimenta os fundos na loja antes de comprar. O fundo equipado também aparece em Sua Equipe e no ranking.' },
  { id: 'profile-titles', title: 'Títulos que tu conquistou', description: 'Teu histórico de treino desbloqueia títulos. Equipa o teu favorito no Perfil para ele aparecer junto do avatar.' },
  { id: 'explorer-equipment', title: 'Novos itens na loja', description: 'Experimenta chapéus, barbas e acessórios no provador e usa as moedas dos teus treinos para desbloquear os favoritos.' },
  { id: 'workout-share-cards', title: 'Teu treino em um cartão', description: 'Compartilha o treino do dia na tela de XP e moedas ou a semana inteira pelo Resumo semanal. Os dois cartões usam teu avatar e o fundo equipado.' },
  { id: 'custom-app-colors', title: 'O app nas tuas cores', description: 'Em Ajustes, vai em XP e recompensas → Brilhos da celebração. A cor que tu escolher muda a chama e o tema do app. Novas cores são liberadas conforme tu sobe de nível.' },
] as const;

type NewsPage = typeof newsPages[number];
const backgrounds = ['pico-ao-amanhecer', 'academia-retro', 'biblioteca-aconchegante', 'castelo-medieval', 'cidade-futurista', 'aurora-boreal'] as const satisfies readonly AvatarConfig['background'][];
const equipment = [
  ['head', 'explorer-hat'], ['head', 'viking-helmet'], ['head', 'military-beret'],
  ['facialHair', 'lumberjack-beard'], ['facialHair', 'walrus-moustache'], ['facialHair', 'horseshoe-moustache'],
  ['extra', 'lifting-belt'], ['extra', 'gym-id-badge'], ['extra', 'captain-armband'],
] as const satisfies readonly (readonly [EquipmentSlot, string])[];

function NewsPreview({ id }: { id: NewsPage['id'] }) {
  switch (id) {
    case 'avatar-backgrounds':
      return <ul className="news-gallery news-backgrounds">{backgrounds.map(id => <li key={id}>
        <img src={avatarBackgroundAsset(id)} alt="" />
        <span>{avatarEquipment.background.find(item => item.id === id)?.name}</span>
      </li>)}</ul>;
    case 'profile-titles':
      return <ul className="news-titles">{profileTitles.filter(([id]) => ['first-step', 'iron-rhythm', 'flame-keeper'].includes(id)).map(([id, name, , , , description]) => <li key={id}>
        <span className="news-title-icon"><Award size={22} aria-hidden="true" /></span>
        <div><strong>{name}</strong><p>{description}</p></div>
      </li>)}</ul>;
    case 'explorer-equipment':
      return <ul className="news-gallery news-equipment">{equipment.map(([slot, id]) => <li key={id}>
        <EquipmentArt slot={slot} id={id} />
        <span>{avatarEquipment[slot].find(item => item.id === id)?.name}</span>
      </li>)}</ul>;
    case 'workout-share-cards':
      return <div className="news-cards">{[['cartao-do-treino', 'Treino do dia'], ['cartao-da-semana', 'Resumo semanal']].map(([file, name]) => <figure key={file}>
        <img src={`${import.meta.env.BASE_URL}news/${file}.png`} alt={`Exemplo de cartão de ${name.toLowerCase()}`} />
        <figcaption>{name}</figcaption>
      </figure>)}</div>;
    case 'custom-app-colors':
      return <ul className="news-gallery news-colors">{auraRewards.map(({ id, name, color, level }) => <li key={id}>
        <i style={{ backgroundColor: color }} aria-hidden="true" />
        <span>{name}<small>Nível {level}</small></span>
      </li>)}</ul>;
  }
}

export function seenNews(storageKey: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  } catch { return []; }
}

export function AppNews({ pages, onSeen, onClose }: { pages: readonly NewsPage[]; onSeen: (id: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const scrollTimer = useRef<number | undefined>(undefined);
  const [index, setIndex] = useState(0);
  const page = pages[index];

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => { node.close(); window.clearTimeout(scrollTimer.current); };
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => onSeen(page.id), 650);
    return () => window.clearTimeout(timer);
  }, [page.id, onSeen]);

  function close() { onSeen(page.id); onClose(); }
  function goTo(next: number) {
    if (next < 0 || next >= pages.length) return;
    onSeen(page.id);
    const node = track.current!;
    node.scrollTo({ left: next * node.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return <dialog className="modal news-dialog" ref={dialog} aria-labelledby="app-news-title" onCancel={event => { event.preventDefault(); close(); }}>
    <header className="news-header">
      <h2 id="app-news-title"><Sparkles size={20} aria-hidden="true" />Novidades do app</h2>
      <button className="icon-button" type="button" onClick={close} aria-label="Fechar novidades"><X size={21} /></button>
    </header>
    <div className="news-track" ref={track} onScroll={event => {
      const node = event.currentTarget;
      window.clearTimeout(scrollTimer.current);
      scrollTimer.current = window.setTimeout(() => {
        setIndex(Math.min(pages.length - 1, Math.max(0, Math.round(node.scrollLeft / node.clientWidth))));
      }, 110);
    }}>
      {pages.map((item, position) => <section className="news-slide" key={item.id} aria-hidden={index !== position}>
        <h3>{item.title}</h3>
        <p>{item.description}</p>
        <NewsPreview id={item.id} />
      </section>)}
    </div>
    <footer className="news-footer">
      <button className="secondary news-back" type="button" onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="Novidade anterior"><ArrowLeft size={19} /></button>
      <div className="news-dots" aria-label={`Página ${index + 1} de ${pages.length}`} role="status">
        {pages.map((item, position) => <i key={item.id} className={position === index ? 'current' : ''} aria-hidden="true" />)}
      </div>
      <button className="primary" type="button" onClick={index + 1 === pages.length ? close : () => goTo(index + 1)}>
        {index + 1 === pages.length ? <>Concluir <Check size={17} /></> : <>Próxima <ArrowRight size={17} /></>}
      </button>
    </footer>
  </dialog>;
}
