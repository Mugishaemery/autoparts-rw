// FR14: the receipt (printable). "Print" lets the buyer save it as a PDF.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api, { errorText } from '../api/client';
import { formatRWF } from '../utils/format';
import { formatDate } from '../utils/orders';

export default function Receipt() {
  const { paymentId } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [r, setR] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/payments/${paymentId}/receipt`).then((res) => setR(res.data.receipt)).catch((e) => setError(errorText(e, lang, t)));
  }, [paymentId, lang, t]);

  if (error) return <p role="alert" className="p-6 text-center text-red-800">{error}</p>;
  if (!r) return <p className="p-6 text-center" aria-busy="true">{t('common.loading')}</p>;

  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <article className="space-y-4 rounded-lg border border-line bg-white p-5">
        <header className="border-b border-line pb-3">
          <p className="text-xl font-extrabold">AutoParts<span className="text-brand-dark"> RW</span></p>
          <h1 className="text-lg font-bold">{t('receipt.title')}</h1>
          <p className="font-mono text-sm">{r.receiptNo}</p>
        </header>

        <dl className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-1">
          <dt className="text-road/70">{t('receipt.date')}</dt><dd>{formatDate(r.paidAt)}</dd>
          <dt className="text-road/70">{t('receipt.customer')}</dt><dd>{r.buyer}</dd>
          <dt className="text-road/70">{t('receipt.paidWith')}</dt><dd>{r.provider === 'mtn' ? 'MTN MoMo' : 'Airtel Money'} {r.phoneMasked}</dd>
          {r.providerTxnId && (<><dt className="text-road/70">{t('receipt.txn')}</dt><dd className="break-all">{r.providerTxnId}</dd></>)}
        </dl>

        {r.orders.map((o) => (
          <section key={o.id} className="border-t border-line pt-3">
            <p className="font-semibold">{o.shop} · #{o.code}</p>
            <ul className="mt-1 space-y-1">
              {o.items.map((i) => (
                <li key={i.part} className="flex justify-between gap-3"><span>{i.name[lang]} × {i.quantity}</span><span>{formatRWF(i.price * i.quantity)}</span></li>
              ))}
            </ul>
            <p className="mt-1 flex justify-between text-sm text-slate-500"><span>{t('checkout.deliveryFee')}</span><span>{formatRWF(o.deliveryFee || 0)}</span></p>
          </section>
        ))}

        <p className="flex justify-between border-t-2 border-ink pt-3 text-xl font-extrabold"><span>{t('cart.total')}</span><span>{formatRWF(r.amount)}</span></p>
        <p className="text-center text-sm text-road/70">{t('receipt.thanks')}</p>
      </article>

      <div className="no-print grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => window.print()} className="min-h-[48px] rounded-lg bg-brand hover:bg-brand-dark font-semibold text-white">{t('receipt.print')}</button>
        <Link to="/orders" className="flex min-h-[48px] items-center justify-center rounded-lg border border-road/30 bg-white font-semibold">{t('orders.title')}</Link>
      </div>
    </div>
  );
}
