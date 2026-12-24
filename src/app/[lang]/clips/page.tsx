import { notFound } from 'next/navigation';
import { i18nFromParams, type LangParams } from '@/lib/i18n/server';
import { pageMeta } from '@/lib/meta';
import { clips } from '@/lib/clips';
import { localized } from '@/lib/events';
import { PageHero } from '@/components/sections/Blocks';

export const generateMetadata = ({ params }: LangParams) => pageMeta(params, 'clips', '/clips');

export default async function Clips({ params }: LangParams) {
  if (!clips.length) notFound();
  const { d, lang } = await i18nFromParams(params);
  const p = d.clipsPage;
  return (
    <>
      <PageHero eyebrow={p.eyebrow} title={p.title} lead={p.lead} />
      <section className="sec sec--top0"><div className="wrap">
        <ul className="clips">
          {clips.map((c) => (
            <li key={c.id} className="clip" data-reveal="">
              {/* Videos load only when played (preload="none"). */}
              <video className="clip__video" src={c.src} poster={c.poster} width={c.width} height={c.height} controls preload="none" playsInline />
              <div className="clip__body">
                <h2 className="clip__title">{localized(c.title, lang)}</h2>
                {c.context || c.date ? <p className="clip__meta">{[c.context, c.date].filter(Boolean).join(' · ')}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      </div></section>
    </>
  );
}
