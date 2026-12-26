import { describe, expect, it } from 'vitest';
import { sharedTrainingDates } from './recapTeam';

describe('datas compartilhadas na retrospectiva', () => {
  it('conta uma vez por data, exige o próprio perfil e filtra o ano', () => {
    expect(sharedTrainingDates([
      { person: 'original', date: '2026-01-03' }, { person: 'sheet', date: '2026-01-03' },
      { person: 'ivan', date: '2026-01-03' }, { person: 'sheet', date: '2026-01-03' },
      { person: 'ivan', date: '2026-01-04' }, { person: 'sheet', date: '2026-01-04' },
      { person: 'original', date: '2025-01-03' }, { person: 'ivan', date: '2025-01-03' },
    ], 'original', 2026)).toBe(1);
  });
  it('combina registros locais e sincronizados, sem contar datas individuais', () => {
    expect(sharedTrainingDates([{ person: 'original', date: '2026-03-05' }, { person: 'ivan', date: '2026-03-05' }, { person: 'original', date: '2026-03-06' }], 'original', 2026)).toBe(1);
  });
});
