import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="space-y-4 px-4 py-16 text-center">
      <p className="text-5xl font-extrabold">404</p>
      <p>{t('common.notFound')}</p>
      <Link to="/" className="inline-flex min-h-[48px] items-center rounded-lg bg-brand hover:bg-brand-dark text-white px-6 font-bold">{t('nav.home')}</Link>
    </div>
  );
}
