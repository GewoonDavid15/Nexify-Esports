'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fmt } from '@/lib/i18n/fmt';
import { Icon } from '../ui/Icon';

export type GameTexts = { gameTitle: string; gameHelp: string; gameStart: string; gameAgain: string; gameScore: string; gameBest: string; gameOver: string; gameLabel: string };

type Thing = { x: number; y: number; w: number; h: number; v: number; loot: boolean };
const BEST_KEY = 'nexify_best';
const H = 340;

const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; } };
const saveBest = (n: number) => { try { localStorage.setItem(BEST_KEY, String(n)); } catch { /* private mode */ } };

/** Small original arcade game for the 404 page: dodge falling storm blocks, collect loot. */
export function StormGame({ t }: { t: GameTexts }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'idle' | 'playing' | 'over'>('idle');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const game = useRef({ px: 0, pv: 0, left: false, right: false, things: [] as Thing[], t: 0, spawn: 0, score: 0, w: 0, raf: 0, last: 0 });

  useEffect(() => setBest(readBest()), []);

  const draw = useCallback(() => {
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const g = game.current;
    const css = getComputedStyle(document.documentElement);
    const col = (v: string, f: string) => css.getPropertyValue(v).trim() || f;
    ctx.clearRect(0, 0, g.w, H);
    // Ground line
    ctx.fillStyle = col('--accent-line', 'rgba(176,139,255,.3)');
    ctx.fillRect(0, H - 6, g.w, 2);
    for (const o of g.things) {
      if (o.loot) {
        ctx.save(); ctx.translate(o.x + o.w / 2, o.y + o.h / 2); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = col('--warn', '#fbbf24'); ctx.fillRect(-o.w / 2.8, -o.h / 2.8, o.w / 1.4, o.h / 1.4); ctx.restore();
      } else {
        ctx.fillStyle = col('--accent', '#b08bff'); ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, 6); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    // Player
    ctx.fillStyle = col('--strong', '#fff');
    ctx.beginPath(); ctx.roundRect(g.px, H - 40, 30, 30, 9); ctx.fill();
    ctx.fillStyle = col('--bg', '#0a0b10');
    ctx.fillRect(g.px + 8, H - 30, 4, 6); ctx.fillRect(g.px + 18, H - 30, 4, 6);
  }, []);

  const resize = useCallback(() => {
    const c = canvasRef.current, wrap = wrapRef.current; if (!c || !wrap) return;
    const w = Math.min(wrap.clientWidth, 640);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = w * dpr; c.height = H * dpr; c.style.width = `${w}px`; c.style.height = `${H}px`;
    c.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = game.current; g.w = w; g.px = Math.min(Math.max(g.px || w / 2 - 15, 0), w - 30);
    draw();
  }, [draw]);

  useEffect(() => { resize(); window.addEventListener('resize', resize); return () => window.removeEventListener('resize', resize); }, [resize]);

  const end = useCallback(() => {
    const g = game.current; cancelAnimationFrame(g.raf);
    const final = Math.floor(g.score);
    setScore(final); setState('over');
    if (final > readBest()) { saveBest(final); setBest(final); }
  }, []);

  const frame = useCallback((now: number) => {
    const g = game.current;
    const dt = Math.min((now - g.last) / 1000, 0.05); g.last = now;
    if (document.hidden) { g.raf = requestAnimationFrame(frame); return; }
    g.t += dt;
    const accel = 2600, max = 420;
    g.pv += ((g.right ? 1 : 0) - (g.left ? 1 : 0)) * accel * dt;
    if (!g.left && !g.right) g.pv *= Math.pow(0.0008, dt);
    g.pv = Math.max(-max, Math.min(max, g.pv));
    g.px = Math.max(0, Math.min(g.w - 30, g.px + g.pv * dt));
    // Spawning gets faster over time
    g.spawn -= dt;
    if (g.spawn <= 0) {
      const loot = Math.random() < 0.18;
      const w = loot ? 20 : 26 + Math.random() * 46;
      // Every few blocks aim at the player, so hugging a wall doesn't win.
      const aimed = !loot && Math.random() < 0.3;
      const x = aimed ? Math.max(0, Math.min(g.w - w, g.px + 15 - w / 2 + (Math.random() - 0.5) * 40)) : Math.random() * (g.w - w);
      g.things.push({ x, y: -40, w, h: loot ? 20 : 18 + Math.random() * 14, v: 140 + g.t * 9 + Math.random() * 80, loot });
      g.spawn = Math.max(0.2, 0.75 - g.t * 0.018);
    }
    const p = { x: g.px + 3, y: H - 37, w: 24, h: 24 };
    for (const o of g.things) o.y += o.v * dt;
    for (const o of g.things) {
      if (o.x < p.x + p.w && o.x + o.w > p.x && o.y < p.y + p.h && o.y + o.h > p.y) {
        if (o.loot) { g.score += 25; o.y = H + 100; } else { draw(); end(); return; }
      }
    }
    g.things = g.things.filter((o) => o.y < H + 40);
    g.score += dt * 10;
    setScore(Math.floor(g.score));
    draw();
    g.raf = requestAnimationFrame(frame);
  }, [draw, end]);

  const start = () => {
    const g = game.current;
    Object.assign(g, { things: [], t: 0, spawn: 0.4, score: 0, pv: 0, left: false, right: false, px: g.w / 2 - 15, last: performance.now() });
    setScore(0); setState('playing');
    canvasRef.current?.focus();
    g.raf = requestAnimationFrame(frame);
  };

  useEffect(() => () => cancelAnimationFrame(game.current.raf), []);

  // Keyboard (only while playing, so the page scrolls normally otherwise)
  useEffect(() => {
    if (state !== 'playing') return;
    const set = (e: KeyboardEvent, v: boolean) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') { game.current.left = v; e.preventDefault(); }
      if (k === 'arrowright' || k === 'd') { game.current.right = v; e.preventDefault(); }
    };
    const down = (e: KeyboardEvent) => set(e, true), up = (e: KeyboardEvent) => set(e, false);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [state]);

  // Touch / mouse: hold on the left or right half
  const point = (e: React.PointerEvent, on: boolean) => {
    if (state !== 'playing') return;
    const r = e.currentTarget.getBoundingClientRect();
    const right = e.clientX - r.left > r.width / 2;
    game.current.left = on && !right; game.current.right = on && right;
  };

  return (
    <section className="game" aria-labelledby="game-title">
      <div className="game__head">
        <h2 id="game-title" className="game__title">{t.gameTitle}</h2>
        <p className="game__scores"><span>{t.gameScore}: <strong>{score}</strong></span><span>{t.gameBest}: <strong>{best}</strong></span></p>
      </div>
      <div className="game__stage" ref={wrapRef}>
        <canvas ref={canvasRef} className="game__canvas" tabIndex={0} role="img" aria-label={t.gameLabel}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); point(e, true); }}
          onPointerUp={(e) => point(e, false)} onPointerCancel={(e) => point(e, false)} />
        {state !== 'playing' ? (
          <div className="game__overlay">
            {state === 'over' ? <p className="game__over">{fmt(t.gameOver, { score })}</p> : null}
            <button type="button" className="btn btn--primary" onClick={start}>
              <Icon name="play" /><span>{state === 'over' ? t.gameAgain : t.gameStart}</span>
            </button>
          </div>
        ) : null}
      </div>
      <p className="game__help">{t.gameHelp}</p>
      <p className="sr-only" role="status" aria-live="polite">{state === 'over' ? fmt(t.gameOver, { score }) : ''}</p>
    </section>
  );
}
