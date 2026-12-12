import { useId, useState } from 'react';
import { Bell, RefreshCw, Trophy, X } from 'lucide-react';
import { APP_DEMO, APP_SANDBOX } from './appSandbox';
import { AvatarArt, AvatarBackdrop } from './AvatarArt';
import { ProfileTitleBadge } from './ProfileTitlePanel';
import { defaultAvatars, type TeamProfile } from './avatars';
import { planLabels } from './routinePlans';
import { streakPeople } from './streaks';
import { rankingPeriods, type RankingPeriod, type useSquatLeaderboard } from './useSquatLeaderboard';
import type { RoutinePlan } from './types';
import './squatLeaderboard.css';

const labels: Record<RankingPeriod, string> = { daily: 'Hoje', weekly: 'Semana', allTime: 'Geral' };
const periods: Record<RankingPeriod, string> = {
  daily: 'Melhor pontuação de cada perfil hoje.',
  weekly: 'Melhor pontuação de cada perfil desde domingo.',
  allTime: 'Melhor pontuação registrada por cada perfil no ranking.',
};
type Leaderboard = ReturnType<typeof useSquatLeaderboard>;

export function SquatLeaderboard({ leaderboard, person, members }: { leaderboard: Leaderboard; person: RoutinePlan; members: TeamProfile[] }) {
  const [period, setPeriod] = useState<RankingPeriod>('daily');
  const id = useId();
  const listing = leaderboard.rankings?.[period];
  const rows = streakPeople.map(profile => {
    const member = members.find(member => member.person === profile);
    return {
      person: profile, avatar: member?.avatar ?? defaultAvatars[profile], title: member?.title,
      score: listing?.find(entry => entry.person === profile)?.score ?? 0,
    };
  }).sort((a, b) => b.score - a.score);
  return <div className="squat-leaderboard">
    <div className="squat-leader-hero">
      <Trophy size={24} aria-hidden="true" />
      <div><strong>Ponto de Virada</strong><small>{APP_DEMO ? 'Ranking local da demonstração' : APP_SANDBOX ? 'Ranking de teste deste aparelho' : 'Ranking da equipe · horário de Brasília'}</small></div>
      {!APP_SANDBOX && <button className="icon-button" aria-label="Atualizar ranking" type="button" onClick={() => void leaderboard.refresh()}><RefreshCw size={16} /></button>}
    </div>
    <div className="squat-leader-tabs" role="tablist" aria-label="Período do ranking">
      {rankingPeriods.map((tab, index) => <button id={`${id}-${tab}`} type="button" key={tab} role="tab" tabIndex={period === tab ? 0 : -1}
        aria-controls={`${id}-panel`} aria-selected={period === tab} onClick={() => setPeriod(tab)}
        onKeyDown={event => {
          const nextIndex = event.key === 'ArrowRight' ? (index + 1) % 3 : event.key === 'ArrowLeft' ? (index + 2) % 3
            : event.key === 'Home' ? 0 : event.key === 'End' ? 2 : undefined;
          if (nextIndex === undefined) return;
          event.preventDefault();
          const next = rankingPeriods[nextIndex];
          setPeriod(next);
          document.getElementById(`${id}-${next}`)?.focus();
        }}>{labels[tab]}</button>)}
    </div>
    <div id={`${id}-panel`} role="tabpanel" tabIndex={0} aria-labelledby={`${id}-${period}`}>
      <p className="subtle">{periods[period]}</p>
      <ol className="squat-leader-list">
        {rows.map(row => {
          const rank = row.score > 0 ? 1 + rows.filter(entry => entry.score > row.score).length : null;
          return <li key={row.person}>
            <span className={rank === 1 ? 'first' : ''} aria-label={rank === null ? 'Sem pontuação' : undefined}>{rank === null ? '–' : `${rank}º`}</span>
            <div className="squat-leader-avatar"><AvatarBackdrop background={row.avatar.background} /><AvatarArt avatar={row.avatar} portrait /></div>
            <div className="squat-leader-identity"><strong>{planLabels[row.person]} {row.person === person && <small>Tu</small>}</strong><ProfileTitleBadge id={row.title} /></div>
            <b>{listing ? <>{row.score} <small>{row.score === 1 ? 'ponto' : 'pontos'}</small></> : '–'}</b>
          </li>;
        })}
      </ol>
      {!listing && <p className="subtle" role="status">{leaderboard.offline ? 'Ranking indisponível no momento.' : 'Carregando ranking…'}</p>}
      {(leaderboard.pending || leaderboard.offline && listing) && <p className="subtle" role="status">{leaderboard.pending ? 'Pontuação aguardando sincronização.' : 'Mostrando a última atualização.'}</p>}
    </div>
  </div>;
}

export function SquatRecordNotice({ leaderboard, onOpen }: { leaderboard: Leaderboard; onOpen: () => void }) {
  const notice = leaderboard.notice;
  if (!notice) return null;
  return <aside className="squat-record-notice" aria-label="Aviso de recorde">
    <Bell size={19} aria-hidden="true" />
    <div role="status"><strong>Novo recorde diário</strong><span>{planLabels[notice.person]} fez {notice.score} {notice.score === 1 ? 'ponto' : 'pontos'} no Ponto de Virada.</span></div>
    <button type="button" className="text-button" onClick={() => { leaderboard.dismissNotice(); onOpen(); }}>Ver ranking</button>
    <button type="button" className="icon-button" aria-label="Dispensar aviso de recorde" onClick={leaderboard.dismissNotice}><X size={16} /></button>
  </aside>;
}
