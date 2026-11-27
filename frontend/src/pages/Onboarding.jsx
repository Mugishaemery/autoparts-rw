// Shown ONLY after the first Google login: choose Role + Language.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { errorText } from '../api/client';
import AuthLayout from '../components/AuthLayout';

export default function Onboarding() {
  const { t, i18n } = useTranslation();
  const { onboard } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('buyer');
  const [lang, setLang] = useState(i18n.language);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = (active) => `min-h-[48px] p-3 rounded-lg border-2 text-left ${active ? 'border-brand bg-brand/10' : 'border-line bg-white'}`;

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await onboard(role, lang);
      navigate(role === 'seller' ? '/seller' : '/');
    } catch (err) {
      setError(errorText(err, i18n.language, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title={t('auth.chooseRole')}>
      <div className="grid gap-3">
        {['buyer', 'seller'].map((r) => (
          <button key={r} type="button" onClick={() => setRole(r)} aria-pressed={role === r} className={pick(role === r)}>
            <span className="block font-semibold">{t(`auth.${r}`)}</span>
            <span className="block text-sm text-road/70">{t(`auth.${r}Hint`)}</span>
          </button>
        ))}
      </div>

      <h2 className="mt-6 mb-2 font-medium">{t('auth.chooseLanguage')}</h2>
      <div className="grid grid-cols-2 gap-3">
        {[['rw', 'Kinyarwanda'], ['en', 'English']].map(([code, label]) => (
          <button key={code} type="button" aria-pressed={lang === code}
            onClick={() => { setLang(code); i18n.changeLanguage(code); }} className={pick(lang === code)}>
            <span className="font-semibold">{label}</span>
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 border border-red-200 text-red-800 p-3">{error}</p>}

      <button type="button" onClick={save} disabled={busy} className="mt-6 w-full min-h-[48px] rounded-lg bg-brand hover:bg-brand-dark text-white font-semibold disabled:opacity-60">
        {busy ? t('common.loading') : t('common.continue')}
      </button>
    </AuthLayout>
  );
}
