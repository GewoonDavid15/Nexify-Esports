import type { Localized } from './events';

/**
 * Your gear and in-game settings, shown on /setup. Real values only.
 * The page (and its links) stay hidden while both lists are empty.
 *
 * Example:
 *   gear: [{ category: 'controller', name: 'Example Pro Controller', note: { en: 'Back paddles for edits', nl: 'Paddles voor edits' } }],
 *   settings: [{ label: { en: 'Look sensitivity', nl: 'Kijkgevoeligheid' }, value: '45 / 45' }],
 */
export interface GearItem { category: 'controller' | 'pc' | 'monitor' | 'headset' | 'chair' | 'other'; name: string; note?: Localized; url?: string }
export interface SettingItem { label: Localized; value: string }

export const gear: GearItem[] = [];
export const settings: SettingItem[] = [];

export const hasSetup = () => gear.length > 0 || settings.length > 0;
