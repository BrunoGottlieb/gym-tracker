import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('./appSandbox', () => ({ APP_SANDBOX: true, APP_DEMO: false }));
vi.mock('./domain', () => ({ parseBackup: () => ({ selectedPlan: 'sheet' }) }));
import { readSandboxAvatars, readSandboxProfile, readSandboxTeamDates } from './sandboxCloudRead';

afterEach(() => vi.unstubAllGlobals());
describe('consulta de dados reais no sandbox', () => {
  it('exige validação do PIN antes de ler o backup, usando GET para o backup', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ valid: true }) }).mockResolvedValueOnce({ ok: true, json: async () => ({ revision: 'r1', payload: '{}', updatedAt: '2026-12-01' }) });
    vi.stubGlobal('fetch', fetcher);
    expect((await readSandboxProfile('sheet', '1234')).state.selectedPlan).toBe('sheet');
    expect(fetcher.mock.calls[0][0]).toContain('/api/profile-pin');
    expect(fetcher.mock.calls[0][1].method).toBe('POST');
    expect(fetcher.mock.calls[1][0]).toContain('/api/backups?person=sheet');
    expect(fetcher.mock.calls[1][1].method).toBe('GET');
    expect(fetcher.mock.calls[1][1].redirect).toBe('error');
  });
  it('não lê o backup quando o PIN é incorreto', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ valid: false }) }); vi.stubGlobal('fetch', fetcher);
    await expect(readSandboxProfile('sheet', '9999')).rejects.toThrow('PIN incorreto'); expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('consulta avatares e datas sem enviar dados de teste', async () => {
    const snapshot = { version: 1, today: '2026-12-25', dates: [], trainingDays: { original: [1], sheet: [1], ivan: [1] } };
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ version: 1, profiles: [] }) }).mockResolvedValueOnce({ ok: true, json: async () => snapshot }); vi.stubGlobal('fetch', fetcher);
    await readSandboxAvatars(); await readSandboxTeamDates();
    expect(fetcher.mock.calls.every(call => call[1].method === 'GET' && !call[1].body)).toBe(true);
  });
});
