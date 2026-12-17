import { stream } from '../config';

export type Platform = 'twitch' | 'kick';
export interface LiveState { enabled: boolean; live?: boolean; platform?: Platform; url?: string; title?: string | null }

const CHANNEL = /^[A-Za-z0-9_]{2,30}$/;

export function streamConfig(env: Record<string, string | undefined> = process.env) {
  const platform = (env.STREAM_PLATFORM || stream.platform) as Platform;
  const channel = (env.STREAM_CHANNEL || stream.channel).trim();
  if (!['twitch', 'kick'].includes(platform) || !CHANNEL.test(channel)) return null;
  return { platform, channel, url: platform === 'twitch' ? `https://twitch.tv/${channel}` : `https://kick.com/${channel}` };
}

/**
 * Checks server-side whether the configured channel is live, so visitors'
 * browsers never contact a third party. Twitch uses DecAPI (no key needed),
 * Kick its public channel endpoint. Any failure counts as offline.
 */
export async function checkLive(env: Record<string, string | undefined> = process.env, fetchImpl: typeof fetch = fetch): Promise<LiveState> {
  const cfg = streamConfig(env);
  if (!cfg) return { enabled: false };
  const base = { enabled: true, platform: cfg.platform, url: cfg.url };
  try {
    if (cfg.platform === 'twitch') {
      const res = await fetchImpl(`https://decapi.me/twitch/uptime/${cfg.channel}`, { signal: AbortSignal.timeout(5000), next: { revalidate: 60 } } as RequestInit);
      const text = (await res.text()).trim().toLowerCase();
      const live = res.ok && !!text && !text.includes('offline') && !text.includes('not found') && !text.includes('error');
      if (!live) return { ...base, live: false };
      const t = await fetchImpl(`https://decapi.me/twitch/title/${cfg.channel}`, { signal: AbortSignal.timeout(5000), next: { revalidate: 60 } } as RequestInit);
      return { ...base, live: true, title: t.ok ? (await t.text()).trim().slice(0, 100) || null : null };
    }
    const res = await fetchImpl(`https://kick.com/api/v2/channels/${cfg.channel}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(5000), next: { revalidate: 60 } } as RequestInit);
    if (!res.ok) return { ...base, live: false };
    const j = (await res.json()) as { livestream?: { session_title?: string } | null };
    return j.livestream ? { ...base, live: true, title: j.livestream.session_title?.slice(0, 100) ?? null } : { ...base, live: false };
  } catch {
    return { ...base, live: false };
  }
}
