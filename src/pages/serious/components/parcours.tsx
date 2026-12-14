import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { ParcoursEntry } from '@/data/parcours';
import { inView, rise, wipe } from '@/utils/motion';

interface ParcoursProps {
  entries: ParcoursEntry[];
}

const Parcours = ({ entries }: ParcoursProps) => {
  const { t } = useTranslation();

  return (
    <motion.section {...inView} id="parcours" className="py-24">
      <div className="mb-12 flex items-center gap-6">
        <motion.span variants={rise} className="label text-primary">
          02
        </motion.span>
        <motion.h2 variants={rise} className="display text-3xl sm:text-4xl">
          {t('sections.parcours')}
        </motion.h2>
        <motion.span variants={wipe} className="h-px flex-1 origin-left bg-rule" />
      </div>

      {entries.map(item => (
        <motion.article key={`${item.type}-${item.start}`} variants={rise} className="grid gap-3 border-t border-rule py-8 md:grid-cols-[140px_1fr] md:gap-8">
          <div className="flex flex-col gap-1">
            <span className="label text-faint">{item.period}</span>
            <span className="label text-primary-dim">{t(`parcours.${item.type}`)}</span>
          </div>
          <div>
            <h3 className="text-xl text-ink" style={{ fontStretch: '105%', letterSpacing: '-0.012em' }}>
              {item.title}
            </h3>
            <p className="mt-1 text-[0.9375rem] text-muted">
              {item.subtitle} · {item.city}
            </p>
            <ul className="mt-4 flex flex-col gap-2">
              {item.details.map(detail => (
                <li key={detail} className="flex gap-3 text-[0.9375rem] text-muted">
                  <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 bg-primary" />
                  {detail}
                </li>
              ))}
            </ul>
          </div>
        </motion.article>
      ))}
    </motion.section>
  );
};

export default Parcours;
