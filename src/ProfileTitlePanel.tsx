import { useId, useMemo, useState } from 'react';
import { Award, Check, ChevronDown, LockKeyhole } from 'lucide-react';
import { profileTitleName, profileTitleProgress, titleCategories, type ProfileTitleId } from './profileTitles';
import type { Session, RoutinePlan } from './types';
import './profileTitles.css';

export function ProfileTitleBadge({ id }: { id?: ProfileTitleId }) {
  const name = id && profileTitleName(id);
  return name ? <span className="profile-title-badge"><Award size={13} aria-hidden="true" />{name}</span> : null;
}

export function ProfileTitleCollection({ history, person, equipped, onSelect }: {
  history: Session[]; person: RoutinePlan; equipped?: ProfileTitleId; onSelect: (id: ProfileTitleId | null) => void;
}) {
  const titles = useMemo(() => profileTitleProgress(history, person), [history, person]);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('Constância');
  const contentId = useId();
  const unlocked = titles.filter(title => title.unlocked).length;
  const entries = titles.filter(title => title.category === category);

  return <section className="profile-title-collection">
    <button type="button" className="profile-title-toggle" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen(value => !value)}>
      <Award size={20} aria-hidden="true" /><strong>Títulos de perfil</strong><span>{unlocked}/{titles.length} liberados</span><ChevronDown size={17} aria-hidden="true" />
    </button>
    <div id={contentId} hidden={!open}>
      {open && <>
        <p className="subtle">Treinos do teu histórico já contam. O título que tu equipar aparece no acampamento e no ranking.</p>
        <div className="profile-title-actions">
          <label>Categoria <select value={category} onChange={event => setCategory(event.target.value)}>
            {titleCategories.map(item => <option key={item}>{item}</option>)}
          </select></label>
          {equipped && <button type="button" className="text-button" onClick={() => onSelect(null)}>Remover título</button>}
        </div>
        <ul className="profile-title-list">
          {entries.map(title => <li key={title.id} data-equipped={equipped === title.id || undefined}>
            <div><strong>{title.name}</strong><p>{title.description}</p></div>
            {title.unlocked ? equipped === title.id
              ? <span className="profile-title-status"><Check size={15} aria-hidden="true" />Equipado</span>
              : <button className="secondary" type="button" aria-label={`Equipar ${title.name}`} onClick={() => onSelect(title.id)}>Equipar</button>
              : <span className="profile-title-status" aria-label={`Bloqueado, progresso ${title.count} de ${title.target}`}><LockKeyhole size={13} aria-hidden="true" />{title.count.toLocaleString('pt-BR')}/{title.target.toLocaleString('pt-BR')}</span>}
          </li>)}
        </ul>
      </>}
    </div>
  </section>;
}
