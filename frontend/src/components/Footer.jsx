import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Wrench } from './Icons';

export default function Footer() {
  const { t } = useTranslation();
  const col = 'meta mb-3 text-slate-400';
  const link = 'block py-1 text-sm text-slate-300 hover:text-white';
  return (
    <footer className="no-print bg-ink pb-20 text-slate-300 md:pb-0">
      <div className="wrap grid gap-10 py-14 md:grid-cols-4">
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-lg font-extrabold text-white"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand"><Wrench className="h-5 w-5" /></span>AutoParts RW</p>
          <p className="text-sm text-slate-400">{t('footer.about')}</p>
        </div>
        <div><p className={col}>{t('footer.shop')}</p>
          <Link to="/parts" className={link}>{t('nav.allParts')}</Link><Link to="/identify" className={link}>{t('nav.identify')}</Link><Link to="/cart" className={link}>{t('nav.cart')}</Link><Link to="/wishlist" className={link}>{t('nav.wishlist')}</Link></div>
        <div><p className={col}>{t('footer.sellers')}</p>
          <Link to="/register?role=seller" className={link}>{t('home.becomeSeller')}</Link><Link to="/seller" className={link}>{t('footer.sellerDashboard')}</Link></div>
        <div><p className={col}>{t('footer.help')}</p>
          <Link to="/#how" className={link}>{t('nav.how')}</Link><Link to="/orders" className={link}>{t('nav.myOrders')}</Link>
          <button type="button" onClick={() => window.dispatchEvent(new Event('open-partbot'))} className={`${link} text-left`}>{t('home.askBot')}</button></div>
      </div>
      <div className="border-t border-slate-800"><div className="wrap flex flex-wrap justify-between gap-2 py-5 font-mono text-[11px] uppercase tracking-widest text-slate-500"><span>© {new Date().getFullYear()} AutoParts RW</span><span>{t('footer.currency')}</span></div></div>
    </footer>
  );
}
