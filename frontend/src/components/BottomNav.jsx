// Mobile bottom navigation: Home, Search, Camera, Cart, Chat (NFR1). Hidden on tablet and desktop.
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCart } from '../context/CartContext';

const item = ({ isActive }) => `relative flex min-h-[56px] flex-1 flex-col items-center justify-center text-xs font-semibold ${isActive ? 'text-brand' : 'text-slate-500'}`;

export default function BottomNav() {
  const { t } = useTranslation();
  const { count } = useCart();
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white shadow-soft md:hidden" aria-label="Bottom">
      <NavLink to="/" end className={item}><span className="text-xl" aria-hidden="true">🏠</span>{t('nav.home')}</NavLink>
      <NavLink to="/parts" className={item}><span className="text-xl" aria-hidden="true">🔍</span>{t('nav.search')}</NavLink>
      <NavLink to="/identify" className={item}><span className="text-xl" aria-hidden="true">📷</span>{t('nav.camera')}</NavLink>
      <NavLink to="/cart" className={item}>
        <span className="text-xl" aria-hidden="true">🛒</span>{t('nav.cart')}
        {count > 0 && <span className="absolute right-[22%] top-1 rounded-full bg-red-700 px-1.5 text-[10px] font-bold text-white">{count}</span>}
      </NavLink>
      {/* Opens PartBot (full screen on phones) */}
      <button type="button" onClick={() => window.dispatchEvent(new Event('open-partbot'))} className="flex min-h-[56px] flex-1 flex-col items-center justify-center text-xs font-semibold text-road">
        <span className="text-xl" aria-hidden="true">💬</span>{t('nav.chat')}
      </button>
    </nav>
  );
}
