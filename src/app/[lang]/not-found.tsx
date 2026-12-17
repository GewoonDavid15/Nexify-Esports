import type { Metadata } from 'next';
import { dictionaries } from '@/lib/i18n';
import { NotFoundBody } from '@/components/sections/NotFoundBody';

export const metadata: Metadata = { title: { absolute: 'Page not found · Nexify' }, robots: { index: false } };

export default function NotFound() {
  const pick = (l: 'en' | 'nl' | 'pt') => {
    const d = dictionaries[l];
    const n = d.notFound;
    return { eyebrow: d.notFound.eyebrow, title: d.notFound.title, text: d.notFound.text, home: d.common.backHome, contact: d.nav.contact,
      game: { gameTitle: n.gameTitle, gameHelp: n.gameHelp, gameStart: n.gameStart, gameAgain: n.gameAgain, gameScore: n.gameScore, gameBest: n.gameBest, gameOver: n.gameOver, gameLabel: n.gameLabel } };
  };
  return <NotFoundBody texts={{ en: pick('en'), nl: pick('nl'), pt: pick('pt') }} />;
}
