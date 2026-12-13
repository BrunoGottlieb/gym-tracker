import { useEffect, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { AvatarArt } from './AvatarArt';
import type { AvatarConfig } from './avatars';
import { localDateKey } from './calendar';
import { createWeeklyCard } from './weeklyCardImage';
import type { weeklyReview } from './weeklyReviewStats';
import './weeklyCard.css';

const cardDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

export function WeeklyCardDialog({ avatar, name, review, onClose }: {
  avatar: AvatarConfig; name: string; review: ReturnType<typeof weeklyReview>; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const avatarSource = useRef<HTMLDivElement>(null);
  const [output, setOutput] = useState<{ file: File; url: string }>();
  const [error, setError] = useState('');
  const [snapshot] = useState(() => ({ avatar, name, review, date: `${cardDate.format(review.start)} — ${cardDate.format(review.end - 1)}` }));

  useEffect(() => { const node = dialog.current!; node.showModal(); return () => { if (node.open) node.close(); }; }, []);
  useEffect(() => {
    if (!avatarSource.current) return;
    let active = true;
    let url: string | undefined;
    void createWeeklyCard({
      avatarElement: avatarSource.current, background: snapshot.avatar.background, name: snapshot.name, date: snapshot.date, review: snapshot.review,
    }).then(blob => {
      if (!active) return;
      url = URL.createObjectURL(blob);
      setOutput({ url, file: new File([blob], `gym-tracker-${localDateKey(snapshot.review.start)}.png`, { type: 'image/png' }) });
    }).catch(() => { if (active) setError('Não foi possível gerar o cartão. Feche e tente novamente.'); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [snapshot]);

  const shareData = output && { files: [output.file], title: 'Resumo semanal · Gym Tracker' };
  const canShare = !!(shareData && typeof navigator.share === 'function' && navigator.canShare?.(shareData));
  return <dialog className="modal weekly-card-dialog" ref={dialog} aria-labelledby="weekly-card-title"
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}>
    <div className="modal-heading"><h2 id="weekly-card-title">Cartão da semana</h2><button type="button" className="icon-button" aria-label="Fechar cartão" onClick={onClose}><X size={20} /></button></div>
    <div className="weekly-card-avatar-source" ref={avatarSource}><AvatarArt avatar={snapshot.avatar} /></div>
    {output ? <>
      <img className="weekly-card-preview" src={output.url} alt={`Cartão de ${snapshot.name}. ${snapshot.date}. Treinos ${snapshot.review.sessions.length}, séries ${snapshot.review.sets}, recordes ${snapshot.review.records.length}.`} />
      <div className="weekly-card-actions">
        <a className={canShare ? 'secondary' : 'primary'} href={output.url} download={output.file.name}><Download size={16} /> Salvar imagem</a>
        {canShare && <button className="primary" type="button" onClick={() => {
          void navigator.share(shareData).catch(err => {
            if (err?.name !== 'AbortError') setError('O compartilhamento falhou. Tu pode salvar a imagem.');
          });
        }}><Share2 size={16} /> Compartilhar</button>}
      </div>
    </> : !error && <p className="subtle" role="status">Preparando a imagem…</p>}
    {error && <p className="alert error" role="alert">{error}</p>}
  </dialog>;
}
