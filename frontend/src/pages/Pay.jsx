// Checkout step 2 (also reached from "Pay now" in the order list): shows what is unpaid and the payment panel.
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { formatRWF } from '../utils/format';
import { orderCode } from '../utils/orders';
import PayPanel from '../components/PayPanel';

export default function Pay() {
  const { checkoutId } = useParams();
  const { state } = useLocation();
  const { t, i18n } = useTranslation();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/orders/checkout/${checkoutId}`).then((r) => setData(r.data)).catch((e) => setError(errorText(e, i18n.language, t)));
  }, [checkoutId, i18n.language, t]);

  if (error) return <p role="alert" className="p-6 text-center text-red-800">{error}</p>;
  if (!data) return <p className="p-6 text-center" aria-busy="true">{t('common.loading')}</p>;

  return (
    <div className="mx-auto max-w-xl space-y-5 px-4 py-6">
      <h1 className="text-2xl font-bold">{t('payment.title')}</h1>
      <section className="rounded-lg border border-line bg-white p-4">
        <ul className="space-y-1">
          {data.orders.map((o) => (
            <li key={o._id} className="flex justify-between"><span>{t('orders.order')} #{orderCode(o._id)}</span><span className="font-semibold">{formatRWF(o.totalAmount)}</span></li>
          ))}
        </ul>
        {!data.allPaid && <p className="mt-3 flex justify-between border-t border-line pt-3 text-lg font-extrabold"><span>{t('cart.total')}</span><span>{formatRWF(data.unpaidTotal)}</span></p>}
      </section>

      {data.allPaid
        ? <p className="text-center">{t('payment.alreadyPaid')} <Link to="/orders" className="font-semibold underline">{t('orders.title')}</Link></p>
        : <PayPanel checkoutId={checkoutId} total={data.unpaidTotal} defaultPhone={(state && state.phone) || ''} />}
    </div>
  );
}
