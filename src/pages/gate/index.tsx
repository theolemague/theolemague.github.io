import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import LangSwitcher from '@/components/ui/lang-switcher';
import ThemeSwitcher from '@/components/ui/theme-switcher';

const Gate = () => {
  const { t } = useTranslation();

  const handleChoose = (version: string) => localStorage.setItem('version', version);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Link
          to="/fun"
          onClick={() => handleChoose('fun')}
          className="rounded-tight border border-rule px-6 py-3 text-base text-ink transition-colors duration-200 active:scale-[0.98] [@media(hover:hover)]:hover:border-primary [@media(hover:hover)]:hover:text-primary">
          {t('gate.fun')}
        </Link>
        <Link
          to="/serious"
          onClick={() => handleChoose('serious')}
          className="rounded-tight border border-rule px-6 py-3 text-base text-ink transition-colors duration-200 active:scale-[0.98] [@media(hover:hover)]:hover:border-primary [@media(hover:hover)]:hover:text-primary">
          {t('gate.serious')}
        </Link>
      </div>
      {/* set before choosing, so the version opens already in the right language and light */}
      <div className="flex items-center gap-5">
        <LangSwitcher />
        <span aria-hidden="true" className="h-3 w-px bg-rule" />
        <ThemeSwitcher />
      </div>
    </main>
  );
};

export default Gate;
