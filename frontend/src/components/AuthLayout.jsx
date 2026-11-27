// Shared shell for Login / Register / Onboarding. Mobile-first: one column, no horizontal scroll.
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher';

export default function AuthLayout({ title, children }) {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-6">
      <div className="w-full max-w-md flex justify-between items-center mb-8">
        <span className="text-xl font-extrabold tracking-tight">AutoParts<span className="text-brand-dark"> RW</span></span>
        <LanguageSwitcher />
      </div>
      <main className="w-full max-w-md bg-white rounded-lg border border-line p-6 sm:p-8">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-road/70 mt-1 mb-6">{t('app.tagline')}</p>
        {children}
      </main>
    </div>
  );
}
