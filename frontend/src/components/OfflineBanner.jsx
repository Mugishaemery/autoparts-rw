// NFR5: shows a friendly message in both languages when the phone loses the internet.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function OfflineBanner() {
  const { t } = useTranslation();
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  if (online) return null;
  return <p role="alert" className="no-print bg-red-700 px-4 py-2 text-center font-semibold text-white">{t('common.offline')}</p>;
}
