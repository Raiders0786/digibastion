import { describe, expect, it, vi } from 'vitest';
import { recordFirstScore } from './record-score';

const row = { username: 'player', score: 100, badge_count: 2, character_rank: 'Satoshi-Level' };
describe('public quiz names never authorize score replacement', () => {
  it('inserts a new name without allowing conflicting updates', async () => {
    const select = vi.fn().mockResolvedValue({ data: [{ id: 'new' }], error: null });
    const store = { upsert: vi.fn().mockReturnValue({ select }) };
    expect(await recordFirstScore(store, row)).toBe(true);
    expect(store.upsert).toHaveBeenCalledWith({ ...row, submission_name: row.username }, { onConflict: 'submission_name', ignoreDuplicates: true });
  });
  it('keeps another player’s existing score even for a higher score', async () => {
    const store = { upsert: vi.fn().mockReturnValue({ select: vi.fn().mockResolvedValue({ data: [], error: null }) }) };
    expect(await recordFirstScore(store, row)).toBe(false);
    expect(store.upsert).toHaveBeenCalledWith({ ...row, submission_name: row.username }, { onConflict: 'submission_name', ignoreDuplicates: true });
  });
  it('does not store private anonymous results', async () => {
    const store = { upsert: vi.fn() };
    expect(await recordFirstScore(store, { ...row, username: 'anon' })).toBe(false);
    expect(store.upsert).not.toHaveBeenCalled();
  });
  it('reports storage failure instead of claiming a recorded score', async () => {
    const store = { upsert: vi.fn().mockReturnValue({ select: vi.fn().mockResolvedValue({ data: null, error: { message: 'unavailable' } }) }) };
    await expect(recordFirstScore(store, row)).rejects.toThrow('Failed to save score.');
  });
});