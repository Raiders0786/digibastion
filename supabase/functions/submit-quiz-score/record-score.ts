type Score = { username: string; score: number; badge_count: number; character_rank: string };
type ReservedScore = Score & { submission_name: string };
type ScoreStore = {
  upsert: (row: ReservedScore, options: { onConflict: string; ignoreDuplicates: boolean }) => {
    select: (columns: string) => PromiseLike<{ data: { id: string }[] | null; error: { message: string } | null }>;
  };
};

// A public username is not proof of ownership. Never overwrite its score.
export async function recordFirstScore(store: ScoreStore, row: Score): Promise<boolean> {
  if (row.username === 'anon') return false;
  const { data, error } = await store.upsert({ ...row, submission_name: row.username }, { onConflict: 'submission_name', ignoreDuplicates: true }).select('id');
  if (error) throw new Error('Failed to save score.');
  return Boolean(data?.length);
}