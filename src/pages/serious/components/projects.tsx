import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { Entry, Link } from '@/data/parse-content';
import { inView, rise, wipe } from '@/utils/motion';

interface ProjectsProps {
  entries: Entry[];
  sideEntries: Entry[];
}

const Projects = ({ entries, sideEntries }: ProjectsProps) => {
  const { t } = useTranslation();

  const renderTags = (tags: string[]) =>
    tags.length > 0 && (
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
        {tags.map(tag => (
          <li key={tag} className="label text-faint">
            {tag}
          </li>
        ))}
      </ul>
    );

  const renderLinks = (links: Link[]) =>
    links.length > 0 && (
      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
        {links.map(link => (
          <a
            key={link.url}
            href={link.url}
            target="_blank"
            rel="noreferrer"
            className="label link inline-flex items-center gap-2 text-ink [@media(hover:hover)]:hover:text-primary">
            {link.text}
            <span aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
    );

  return (
    <motion.section {...inView} id="projects" className="py-24">
      <div className="mb-12 flex items-center gap-6">
        <motion.span variants={rise} className="label text-primary">
          01
        </motion.span>
        <motion.h2 variants={rise} className="display text-3xl sm:text-4xl">
          {t('sections.projects')}
        </motion.h2>
        <motion.span variants={wipe} className="h-px flex-1 origin-left bg-rule" />
      </div>

      <motion.p variants={rise} className="label mb-6 text-faint">
        {t('projects.selected')}
      </motion.p>
      {entries.map(project => (
        <motion.article key={project.title} variants={rise} className="grid gap-3 border-t border-rule py-8 md:grid-cols-[220px_1fr] md:gap-8">
          <div className="flex flex-col gap-1">
            <h3 className="text-lg text-ink" style={{ fontStretch: '105%', letterSpacing: '-0.012em' }}>
              {project.title}
            </h3>
            <span className="label text-faint">{project.subtitle}</span>
          </div>
          <div>
            <p className="max-w-[62ch] text-[0.9375rem] text-muted">{project.description}</p>
            {renderTags(project.tags)}
            {renderLinks(project.links)}
          </div>
        </motion.article>
      ))}

      <motion.p variants={rise} className="label mt-16 mb-6 text-faint">
        {t('projects.personal')}
      </motion.p>
      <div className="grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">
        {sideEntries.map(project => (
          <motion.article key={project.title} variants={rise} className="flex flex-col border-t border-rule py-8">
            {project.icon && <img src={project.icon} alt="" width={64} height={64} loading="lazy" className="mb-5 size-16 rounded-[22%]" />}
            <h3 className="text-lg text-ink" style={{ fontStretch: '105%', letterSpacing: '-0.012em' }}>
              {project.title}
            </h3>
            <p className="mt-3 text-[0.9375rem] text-muted">{project.description}</p>
            {renderTags(project.tags)}
            {renderLinks(project.links)}
          </motion.article>
        ))}
      </div>

      <motion.div variants={rise} className="mt-16 border-t border-rule pt-8">
        <h3 className="text-lg text-ink" style={{ fontStretch: '105%', letterSpacing: '-0.012em' }}>
          {t('projects.idea')}
        </h3>
        <p className="mt-3 max-w-[62ch] text-[0.9375rem] text-muted">{t('projects.idea-text')}</p>
        <a href="#contact" className="label link group mt-6 inline-flex items-center gap-3 text-ink [@media(hover:hover)]:hover:text-primary">
          {t('projects.idea-cta')}
          <span aria-hidden="true" className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] [@media(hover:hover)]:group-hover:translate-y-1">
            ↓
          </span>
        </a>
      </motion.div>
    </motion.section>
  );
};

export default Projects;
