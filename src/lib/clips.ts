import type { Localized } from './events';

/**
 * Clips and highlights, shown on /clips and hosted on this site itself (no YouTube embeds).
 * Put short videos in public/clips/ as MP4 (H.264, ideally under ~15 MB each, 1080p or 720p)
 * with a poster image (JPG/WebP, same aspect ratio) and give their real size.
 * The page (and its links) stay hidden while the list is empty.
 *
 * Example:
 *   { id: 'cashcup-endgame', title: { en: 'Cash Cup endgame', nl: 'Cash Cup-endgame' }, src: '/clips/cashcup-endgame.mp4',
 *     poster: '/clips/cashcup-endgame.jpg', width: 1920, height: 1080, date: '2026-11', context: 'Cash Cup' },
 */
export interface Clip { id: string; title: Localized; src: string; poster: string; width: number; height: number; date?: string; context?: string }

export const clips: Clip[] = [];
