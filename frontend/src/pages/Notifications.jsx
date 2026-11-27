// FR17: order confirmed, payment success, order shipped / delivered.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { formatDate } from '../utils/orders';

export default function Notifications() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/notifications').then((r) => setData(r.data)).catch((e) => setError(errorText(e, lang, t)));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const readAll = async () => { await api.patch('/notifications/read-all').catch(() => {}); load(); };
  const readOne = (id) => api.patch(`/notifications/${id}/read`).catch(() => {});

  if (!data) return <p className="p-6 text-center">{error || t('common.loading')}</p>;
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{t('notifications.title')}</h1>
        {data.unread > 0 && <button type="button" onClick={readAll} className="min-h-[48px] rounded-lg border border-road/30 bg-white px-4 font-semibold">{t('notifications.readAll')}</button>}
      </div>
      {data.items.length === 0 && <p className="py-10 text-center">{t('notifications.none')}</p>}
      <ul className="space-y-2">
        {data.items.map((n) => (
          <li key={n._id}>
            <Link to={n.link || '/notifications'} onClick={() => readOne(n._id)}
              className={`block rounded-lg border p-4 ${n.read ? 'border-line bg-white' : 'border-brand bg-brand/10'}`}>
              <p className={n.read ? '' : 'font-bold'}>{n.message[lang]}</p>
              <p className="text-sm text-road/70">{formatDate(n.createdAt)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
