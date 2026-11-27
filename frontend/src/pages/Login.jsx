// FR1 + FR2: Login with Email/Password OR Google. Works on a 360px phone.
import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { API_URL, errorText } from '../api/client';
import AuthLayout from '../components/AuthLayout';
import { roleHome } from '../utils/roles';

const inputClass = 'w-full min-h-[48px] px-4 rounded-lg border border-road/30 bg-white text-base';

export default function Login() {
  const { t, i18n } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(params.get('error') === 'google' ? t('auth.googleError') : '');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true); // loading state (NFR5)
    try {
      const u = await login(form.email, form.password);
      navigate((location.state && location.state.from) || roleHome(u.role), { replace: true }); // back to where they came from
    } catch (err) {
      setError(errorText(err, i18n.language, t)); // message in the user's language
    } finally {
      setBusy(false);
    }
  };

  // Google login: the browser goes to our BACKEND, which talks to Google. No keys in the frontend.
  const googleUrl = `${API_URL}/auth/google`;

  return (
    <AuthLayout title={t('auth.login')}>
      <a href={googleUrl} className="flex items-center justify-center gap-3 w-full min-h-[48px] rounded-lg border border-road/30 bg-white font-semibold">
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/>
          <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/>
          <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/>
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/>
        </svg>
        {t('auth.googleLogin')}
      </a>

      <div className="flex items-center gap-3 my-5 text-road/60">
        <hr className="flex-1 border-line" /> {t('common.or')} <hr className="flex-1 border-line" />
      </div>

      <form onSubmit={submit} className="space-y-4" noValidate>
        <label className="block">
          <span className="block mb-1 font-medium">{t('auth.email')}</span>
          <input type="email" autoComplete="email" required className={inputClass}
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="block">
          <span className="block mb-1 font-medium">{t('auth.password')}</span>
          <input type="password" autoComplete="current-password" required className={inputClass}
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>

        {error && <p role="alert" className="rounded-lg bg-red-50 border border-red-200 text-red-800 p-3">{error}</p>}

        <button type="submit" disabled={busy} className="w-full min-h-[48px] rounded-lg bg-brand hover:bg-brand-dark text-white font-semibold disabled:opacity-60">
          {busy ? t('common.loading') : t('auth.login')}
        </button>
      </form>

      <p className="mt-6 text-center">
        {t('auth.noAccount')}{' '}
        <Link to="/register" className="font-semibold underline">{t('auth.register')}</Link>
      </p>
    </AuthLayout>
  );
}
