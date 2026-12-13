import { useEffect, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { AvatarArt } from './AvatarArt';
import type { AvatarConfig } from './avatars';
import { localDateKey } from './calendar';
import { createShareCard, type ShareCard } from './weeklyCardImage';
import './weeklyCard.css';

const cardDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

export function ShareCardDialog({ avatar, card, onClose }: {
  avatar: AvatarConfig; card: ShareCard; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const avatarSource = useRef<HTMLDivElement>(null);
  const [output, setOutput] = useState<{ file: File; url: string }>();
  const [error, setError] = useState('');
  const [snapshot] = useState(() => ({ avatar, card }));
  const content = snapshot.card;
  const start = 'review' in content ? content.review.start : content.workout.session.finishedAt ?? content.workout.session.startedAt;
  const date = 'review' in content ? `${cardDate.format(start)} — ${cardDate.format(content.review.end - 1)}` : cardDate.format(start);
  const title = 'review' in content ? 'Cartão da semana' : 'Cartão do treino';
  const alt = 'review' in content
    ? `Cartão de ${content.name}. ${date}. Treinos ${content.review.sessions.length}, séries ${content.review.sets}, recordes ${content.review.records.length}.`
    : `${content.workout.session.workoutName}. ${date}. ${content.workout.xp.sets} séries, ${content.workout.xp.xp} XP, ${content.workout.coins} moedas.`;

  useEffect(() => { const node = dialog.current!; node.showModal(); return () => { if (node.open) node.close(); }; }, []);
  useEffect(() => {
    if (!avatarSource.current) return;
    let active = true;
    let url: string | undefined;
    void createShareCard({
      avatarElement: avatarSource.current, background: snapshot.avatar.background, card: content, date,
    }).then(blob => {
      if (!active) return;
      url = URL.createObjectURL(blob);
      const prefix = 'review' in content ? 'gym-tracker' : 'gym-tracker-treino';
      setOutput({ url, file: new File([blob], `${prefix}-${localDateKey(start)}.png`, { type: 'image/png' }) });
    }).catch(() => { if (active) setError('Não foi possível gerar o cartão. Feche e tente novamente.'); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [snapshot, content, date, start]);

  const shareData = output && { files: [output.file], title: `${title} · Gym Tracker` };
  const canShare = !!(shareData && typeof navigator.share === 'function' && navigator.canShare?.(shareData));
  return <dialog className="modal weekly-card-dialog" ref={dialog} aria-labelledby="weekly-card-title"
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}>
    <div className="modal-heading"><h2 id="weekly-card-title">{title}</h2><button type="button" className="icon-button" aria-label="Fechar cartão" onClick={onClose}><X size={20} /></button></div>
    <div className="weekly-card-avatar-source" ref={avatarSource}><AvatarArt avatar={snapshot.avatar} /></div>
    {output ? <>
      <img className="weekly-card-preview" src={output.url} alt={alt} />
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
