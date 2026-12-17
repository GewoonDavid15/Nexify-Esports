import { describe, expect, it } from 'vitest';
import { checkLive, streamConfig } from '../src/lib/live/check';

const respond = (map: Record<string, { status?: number; body: string }>) =>
  (async (url: string) => {
    const hit = Object.entries(map).find(([k]) => url.includes(k));
    return new Response(hit ? hit[1].body : 'not found', { status: hit ? hit[1].status ?? 200 : 404 });
  }) as unknown as typeof fetch;

describe('live stream status', () => {
  it('is disabled without a valid channel', async () => {
    expect(streamConfig({ STREAM_CHANNEL: '' })).toBeNull();
    expect(streamConfig({ STREAM_CHANNEL: 'bad name!' })).toBeNull();
    expect(await checkLive({ STREAM_CHANNEL: '' })).toEqual({ enabled: false });
  });
  it('twitch: live with title, offline otherwise', async () => {
    const env = { STREAM_PLATFORM: 'twitch', STREAM_CHANNEL: 'nexify' };
    const live = await checkLive(env, respond({ '/uptime/': { body: '1 hour, 2 minutes' }, '/title/': { body: 'Ranked grind' } }));
    expect(live).toEqual({ enabled: true, live: true, platform: 'twitch', url: 'https://twitch.tv/nexify', title: 'Ranked grind' });
    const off = await checkLive(env, respond({ '/uptime/': { body: 'nexify is offline' } }));
    expect(off).toMatchObject({ enabled: true, live: false });
  });
  it('kick: reads the livestream field; errors count as offline', async () => {
    const env = { STREAM_PLATFORM: 'kick', STREAM_CHANNEL: 'nexify' };
    const live = await checkLive(env, respond({ 'kick.com': { body: JSON.stringify({ livestream: { session_title: 'Cash Cup' } }) } }));
    expect(live).toMatchObject({ live: true, platform: 'kick', url: 'https://kick.com/nexify', title: 'Cash Cup' });
    expect(await checkLive(env, respond({ 'kick.com': { status: 403, body: 'blocked' } }))).toMatchObject({ live: false });
    expect(await checkLive(env, (async () => { throw new Error('down'); }) as unknown as typeof fetch)).toMatchObject({ live: false });
  });
});
