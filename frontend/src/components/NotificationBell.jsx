// FR17: bell with the number of unread notifications. The header in Part 6 will include it.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function NotificationBell() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return undefined;
    const load = () => api.get('/notifications').then((r) => setUnread(r.data.unread)).catch(() => {});
    load();
    const id = setInterval(load, 60000); // check once a minute (light on data)
    return () => clearInterval(id);
  }, [user]);

  if (!user) return null;
  return (
    <Link to="/notifications" aria-label={`${t('notifications.title')} (${unread})`} className="relative inline-flex min-h-[48px] min-w-[48px] items-center justify-center text-2xl">
      <span aria-hidden="true">🔔</span>
      {unread > 0 && <span className="absolute right-1 top-1 rounded-full bg-red-700 px-1.5 text-xs font-bold text-white">{unread}</span>}
    </Link>
  );
}
