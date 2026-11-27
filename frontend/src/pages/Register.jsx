// FR1: Register with email + password. User picks Buyer or Seller (Admin is never an option).
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { errorText } from '../api/client';
import AuthLayout from '../components/AuthLayout';
import { roleHome } from '../utils/roles';

const inputClass = 'w-full min-h-[48px] px-4 rounded-lg border border-road/30 bg-white text-base';

export default function Register() {
  const { t, i18n } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: params.get('role') === 'seller' ? 'seller' : 'buyer' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = await register({ ...form, language: i18n.language }); // keep the language they are reading now
      navigate(roleHome(u.role));
    } catch (err) {
      setError(errorText(err, i18n.language, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title={t('auth.register')}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <label className="block">
          <span className="block mb-1 font-medium">{t('auth.name')}</span>
          <input type="text" autoComplete="name" required minLength={2} className={inputClass}
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="block">
          <span className="block mb-1 font-medium">{t('auth.email')}</span>
          <input type="email" autoComplete="email" required className={inputClass}
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="block">
          <span className="block mb-1 font-medium">{t('auth.password')}</span>
          <input type="password" autoComplete="new-password" required minLength={8} className={inputClass}
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <span className="text-sm text-road/70">{t('auth.passwordHint')}</span>
        </label>

        <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <legend className="mb-2 font-medium">{t('auth.chooseRole')}</legend>
          {['buyer', 'seller'].map((r) => (
            <button key={r} type="button" onClick={() => setForm({ ...form, role: r })} aria-pressed={form.role === r}
              className={`min-h-[48px] p-3 rounded-lg border-2 text-left ${form.role === r ? 'border-brand bg-brand/10' : 'border-line bg-white'}`}>
              <span className="block font-semibold">{t(`auth.${r}`)}</span>
              <span className="block text-sm text-road/70">{t(`auth.${r}Hint`)}</span>
            </button>
          ))}
        </fieldset>

        {error && <p role="alert" className="rounded-lg bg-red-50 border border-red-200 text-red-800 p-3">{error}</p>}

        <button type="submit" disabled={busy} className="w-full min-h-[48px] rounded-lg bg-brand hover:bg-brand-dark text-white font-semibold disabled:opacity-60">
          {busy ? t('common.loading') : t('auth.register')}
        </button>
      </form>

      <p className="mt-6 text-center">
        {t('auth.haveAccount')} <Link to="/login" className="font-semibold underline">{t('auth.login')}</Link>
      </p>
    </AuthLayout>
  );
}
