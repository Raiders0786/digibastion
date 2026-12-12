import { describe, expect, it } from 'vitest';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../publicConfig';

describe('public Supabase configuration', () => {
  it('provides valid browser configuration when build-time variables are absent', () => {
    expect(new URL(SUPABASE_URL).protocol).toBe('https:');
    expect(SUPABASE_URL).toContain('.supabase.co');
    // Either the newer publishable key or the older three-part token.
    expect(SUPABASE_PUBLISHABLE_KEY.startsWith('sb_publishable_') || SUPABASE_PUBLISHABLE_KEY.split('.').length === 3).toBe(true);
  });
});
