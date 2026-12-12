import { useState } from 'react';
import { Layers, Trash2 } from 'lucide-react';
import { AvatarArt, AvatarBackdrop } from './AvatarArt';
import { ProfileTitleBadge } from './ProfileTitlePanel';
import { MAX_OUTFITS, MAX_OUTFIT_NAME, type SavedOutfit } from './savedOutfits';
import './savedOutfits.css';

export function SavedOutfitsPanel({ outfits, sandboxPreview, onSave, onEquip, onDelete }: {
  outfits: SavedOutfit[];
  sandboxPreview: boolean;
  onSave: (name: string) => boolean;
  onEquip: (id: string) => boolean;
  onDelete: (id: string) => void;
}) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [removing, setRemoving] = useState<string>();
  return <section className="profile-equipment saved-outfits" aria-label="Visuais salvos">
    <div className="avatar-section-heading"><h2><Layers size={18} /> Visuais salvos</h2></div>
    <form onSubmit={event => {
      event.preventDefault();
      if (onSave(name)) { setName(''); setMessage('Visual salvo.'); }
      else setMessage('Confira o nome e o limite de visuais salvos.');
    }}>
      <label>Nome para o visual equipado
        <input value={name} onChange={event => setName(event.target.value)} maxLength={MAX_OUTFIT_NAME} placeholder="Ex.: Treino retrô" />
      </label>
      <button className="secondary" type="submit" disabled={!name.trim() || outfits.length >= MAX_OUTFITS}>Salvar visual atual</button>
    </form>
    <p className="subtle">{sandboxPreview ? 'O visual salvo usa os itens equipados. As peças só em prévia ficam no provador.' : 'Guarda cabelo, equipamentos, fundo e título já equipados.'}</p>
    {outfits.length >= MAX_OUTFITS && <p className="subtle">Limite de {MAX_OUTFITS} visuais salvos.</p>}
    {outfits.length > 0 && <ul>{outfits.map(outfit => <li key={outfit.id}>
      <span className="saved-outfit-portrait"><AvatarBackdrop background={outfit.avatar.background} /><AvatarArt avatar={outfit.avatar} portrait /></span>
      <div><strong>{outfit.name}</strong><ProfileTitleBadge id={outfit.title ?? undefined} /></div>
      {removing === outfit.id ? <div className="saved-outfit-actions">
        <button className="text-button" type="button" onClick={() => setRemoving(undefined)}>Cancelar</button>
        <button className="danger-button compact" type="button" onClick={() => { onDelete(outfit.id); setRemoving(undefined); setMessage('Visual removido.'); }}>Remover</button>
      </div> : <div className="saved-outfit-actions">
        <button className="secondary" type="button" aria-label={`Equipar visual ${outfit.name}`} onClick={() => setMessage(onEquip(outfit.id) ? `${outfit.name} equipado.` : 'Algum item deste visual está indisponível.')}>Equipar</button>
        <button className="icon-button" type="button" aria-label={`Remover visual ${outfit.name}`} onClick={() => setRemoving(outfit.id)}><Trash2 size={15} /></button>
      </div>}
    </li>)}</ul>}
    <p className="subtle" role="status">{message}</p>
  </section>;
}
