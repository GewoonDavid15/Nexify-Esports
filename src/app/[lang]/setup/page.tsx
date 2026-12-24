import { notFound } from 'next/navigation';
import { i18nFromParams, type LangParams } from '@/lib/i18n/server';
import { pageMeta } from '@/lib/meta';
import { gear, settings, hasSetup } from '@/lib/setup';
import { localized } from '@/lib/events';
import { PageHero, SectionHead } from '@/components/sections/Blocks';
import { Icon, type IconName } from '@/components/ui/Icon';

export const generateMetadata = ({ params }: LangParams) => pageMeta(params, 'setup', '/setup');

const icons: Record<string, IconName> = { controller: 'gamepad', pc: 'code', monitor: 'layers', headset: 'megaphone', chair: 'user', other: 'spark' };

export default async function Setup({ params }: LangParams) {
  if (!hasSetup()) notFound();
  const { d, lang } = await i18nFromParams(params);
  const p = d.setupPage;
  return (
    <>
      <PageHero eyebrow={p.eyebrow} title={p.title} lead={p.lead} />
      <div className="wrap setup">
        {gear.length ? (
          <section className="sec sec--top0" aria-labelledby="gear-title">
            <SectionHead title={p.gearTitle} id="gear-title" align="left" />
            <ul className="gear">
              {gear.map((g) => (
                <li key={g.name} className="gear__item" data-reveal="" data-spot="">
                  <span className="gear__icon" aria-hidden><Icon name={icons[g.category]} /></span>
                  <div>
                    <p className="gear__cat">{p.categories[g.category]}</p>
                    <p className="gear__name">{g.url ? <a href={g.url} target="_blank" rel="noopener noreferrer">{g.name}<span className="sr-only"> {d.common.newTab}</span></a> : g.name}</p>
                    {g.note ? <p className="gear__note">{localized(g.note, lang)}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {settings.length ? (
          <section className="sec" aria-labelledby="settings-title">
            <SectionHead title={p.settingsTitle} id="settings-title" align="left" />
            <dl className="qfacts" data-reveal="">
              {settings.map((s) => <div key={s.value + localized(s.label, lang)} className="qfacts__item"><dt>{localized(s.label, lang)}</dt><dd>{s.value}</dd></div>)}
            </dl>
          </section>
        ) : null}
      </div>
    </>
  );
}
