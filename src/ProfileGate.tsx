import { useState, type FormEvent } from 'react';
import { ArrowRight, Dumbbell, LockKeyhole, UserRound } from 'lucide-react';
import { AvatarArt, AvatarBackdrop } from './AvatarArt';
import { profileAvatar, type AvatarConfig } from './avatars';
import { planLabels } from './routinePlans';
import type { AppState, RoutinePlan } from './types';
import type { TeamMember } from './useTeamProfiles';
import './profileGate.css';
import { PinEntry } from './PinEntry';
import { equippedAura, levelProgress } from './gamification';

const people: RoutinePlan[] = ['original', 'sheet', 'ivan'];

export function ProfileGate({ state, members, sandbox, onChoose, onVisitor }: {
  state: AppState; members: TeamMember[]; sandbox: boolean;
  onChoose: (person: RoutinePlan, pin: string) => Promise<boolean>;
  onVisitor: () => void;
}) {
  const [chosen, setChosen] = useState<RoutinePlan | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const avatars = new Map(members.map(member => [member.person, member.avatar]));
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!chosen || pin.length !== 4 || busy) return;
    setBusy(true); setError('');
    try {
      if (await onChoose(chosen, pin)) return;
      setError('PIN incorreto. Confira os quatro números e tente de novo.'); setPin('');
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Não foi possível validar o PIN.'); }
    finally { setBusy(false); }
  }
  if (chosen) return <div className="app-shell" data-aura-theme={equippedAura(state).id}><PinEntry name={planLabels[chosen]} value={pin} onChange={value => { setPin(value); setError(''); }} onSubmit={() => void submit({ preventDefault() {} } as FormEvent)} onBack={() => { setChosen(null); setPin(''); setError(''); }} busy={busy} error={error} sandbox={sandbox} /></div>;
  return <div className="app-shell" data-aura-theme={equippedAura(state).id}><main className="profile-gate">
    <div className="profile-gate-glow" aria-hidden="true" />
    <section className="profile-gate-panel">
      <div className="profile-gate-brand"><span><Dumbbell size={21} /></span><b>gym tracker<span>.</span></b></div>
      <span className="profile-gate-eyebrow">BEM-VINDO DE VOLTA</span>
      <h1>Quem vai treinar hoje?</h1>
      <p className="profile-gate-intro">Escolha um perfil para abrir seus treinos e seu progresso.</p>
      <div className="profile-gate-grid" aria-label="Perfis disponíveis">
        {people.map(person => {
          const avatar: AvatarConfig = avatars.get(person) ?? profileAvatar(state, person);
          const member = members.find(item => item.person === person);
          const active = chosen === person;
          return <button key={person} type="button" className={`profile-gate-card ${active ? 'selected' : ''}`} aria-pressed={active} onClick={() => { setChosen(person); setPin(''); setError(''); }}>
            <span className="profile-gate-portrait"><AvatarBackdrop background={avatar.background} /><AvatarArt avatar={avatar} waistUp /></span>
            <span className="profile-gate-name">{planLabels[person]}</span>
            <span className="profile-gate-card-note">{member?.known ? `Nível ${levelProgress(member.xp).level}` : 'Nível indisponível'}</span>
            <span className="profile-gate-arrow"><ArrowRight size={17} /></span>
          </button>;
        })}
        <button type="button" className="profile-gate-card visitor-card" onClick={onVisitor}>
          <span className="profile-gate-visitor-art"><UserRound size={43} strokeWidth={1.5} /></span>
          <span className="profile-gate-name">Visitante</span>
          <span className="profile-gate-card-note">Explorar demonstração</span>
          <span className="profile-gate-arrow"><ArrowRight size={17} /></span>
        </button>
      </div>
      {chosen && <form className="profile-gate-pin" onSubmit={event => void submit(event)}>
        <div><LockKeyhole size={19} /><span><strong>PIN de {planLabels[chosen]}</strong><small>Digite os quatro números para continuar.</small></span></div>
        <input autoFocus aria-label={`PIN de ${planLabels[chosen]}`} inputMode="numeric" type="password" pattern="[0-9]{4}" maxLength={4} value={pin} onChange={event => { setPin(event.target.value.replace(/\D/g, '').slice(0, 4)); setError(''); }} placeholder="••••" />
        {error && <p className="profile-gate-error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={pin.length !== 4 || busy}>{busy ? 'Verificando…' : 'Entrar no perfil'}<ArrowRight size={17} /></button>
      </form>}
      {sandbox && <p className="profile-gate-sandbox">Prévia sandbox: qualquer PIN de quatro números funciona.</p>}
    </section>
  </main></div>;
}
