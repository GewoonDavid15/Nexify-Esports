'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import type { LiveState } from '@/lib/live/check';
import { Icon } from '../ui/Icon';

/** "Live on Twitch/Kick" pill; renders nothing unless a configured channel is live. */
export function LiveBadge({ t }: { t: { twitch: string; kick: string; newTab: string } }) {
  const [s, setS] = useState<LiveState | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => fetch('/api/live').then((r) => r.json()).then((j: LiveState) => { if (alive) setS(j); }).catch(() => {});
    load();
    const id = setInterval(load, 60_000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  const on = s?.enabled && s.live && s.url && s.platform;
  return (
    <AnimatePresence>
      {on ? (
        <m.a className="live" href={s.url} target="_blank" rel="noopener noreferrer"
          initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
          <span className="live__dot" aria-hidden />
          <strong>{s.platform === 'kick' ? t.kick : t.twitch}</strong>
          {s.title ? <span className="live__title">{s.title}</span> : null}
          <Icon name="arrowUpRight" />
          <span className="sr-only"> {t.newTab}</span>
        </m.a>
      ) : null}
    </AnimatePresence>
  );
}
