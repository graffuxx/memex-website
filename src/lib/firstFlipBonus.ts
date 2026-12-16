const liveProject = 'vnwvwwukqlbwzqroaqeu.supabase.co';

export function firstFlipBonusConfig() {
  const rewardUrl = process.env.FIRST_FLIP_METRICS_URL;
  const key = process.env.FIRST_FLIP_METRICS_KEY;
  const signupUrl = process.env.NEXT_PUBLIC_SUPPORTER_SANDBOX_DB_URL;
  const signupKey = process.env.NEXT_PUBLIC_SUPPORTER_SANDBOX_PUBLISHABLE_KEY;
  if (process.env.FIRST_FLIP_BONUS_ENABLED !== 'true' || process.env.VERCEL_ENV === 'production' ||
      !rewardUrl || !key || !signupUrl || !signupKey) return null;

  try {
    const reward = new URL(rewardUrl);
    const auth = new URL(signupUrl);
    if (reward.hostname === liveProject || reward.origin !== auth.origin) return null;
    return {ticketUrl: new URL('/rest/v1/rpc/issue_first_flip_signup', reward), key};
  } catch {
    return null;
  }
}
