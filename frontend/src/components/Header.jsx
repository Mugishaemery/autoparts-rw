// A) slim dark top bar  B) white header: logo, big search, icons  C) plain sub-nav. Hamburger menu on phones.
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { roleHome } from '../utils/roles';
import LanguageSwitcher from './LanguageSwitcher';
import NotificationBell from './NotificationBell';
import { Cart, Heart, Pin, Search, User, Wrench } from './Icons';

const sub = ({ isActive }) => `inline-flex min-h-[44px] items-center border-b-2 px-1 text-sm font-medium ${isActive ? 'border-brand text-brand' : 'border-transparent text-slate-500 hover:text-ink'}`;
const drawer = ({ isActive }) => `flex min-h-[48px] w-full items-center rounded-lg px-3 font-semibold ${isActive ? 'bg-ink text-white' : 'text-ink hover:bg-slate-100'}`;

export default function Header() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => { setOpen(false); }, [location.pathname]); // close the menu after choosing a page
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const role = user && user.role;
  const showCart = !user || role === 'buyer';
  const doLogout = async () => { await logout(); navigate('/'); };
  const search = (e) => { e.preventDefault(); navigate(`/parts?q=${encodeURIComponent(q.trim())}`); };
  const links = [
    ['/', t('nav.home'), true], ['/parts', t('nav.allParts')], ['/identify', t('nav.identify')], ['/#how', t('nav.how')],
    ...(role === 'buyer' ? [['/orders', t('nav.orders')]] : []),
    ...(role === 'seller' ? [['/seller', t('nav.dashboard')]] : []),
    ...(role === 'admin' ? [['/admin', t('nav.admin')]] : []),
  ];

  const searchBar = (
    <form onSubmit={search} role="search" className="relative flex w-full">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('parts.searchPlaceholder')} aria-label={t('parts.searchPlaceholder')}
        className="min-h-[48px] w-full rounded-lg border border-slate-300 bg-white pl-12 pr-28 text-base placeholder:text-slate-400" />
      <button type="submit" className="absolute right-1.5 top-1.5 bottom-1.5 rounded-md bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">{t('home.search')}</button>
    </form>
  );

  return (
    <header className="no-print sticky top-0 z-30 bg-white shadow-sm">
      {/* A) Top bar (desktop) */}
      <div className="hidden bg-ink text-slate-300 md:block">
        <div className="wrap flex items-center justify-between py-1.5 text-xs">
          <span className="inline-flex items-center gap-1.5"><Pin className="h-3.5 w-3.5" />{t('nav.location')}</span>
          <span className="flex items-center gap-4">
            <LanguageSwitcher compact />
            <Link to={user ? (role === 'buyer' ? '/orders' : roleHome(role)) : '/login'} className="font-mono uppercase tracking-widest hover:text-white">{t('nav.myOrders')}</Link>
          </span>
        </div>
      </div>

      {/* B) Main header */}
      <div className="border-b border-line">
        <div className="wrap flex items-center gap-3 py-3 md:gap-6">
          <Link to="/" className="flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight text-ink">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white"><Wrench className="h-5 w-5" /></span>
            <span>AutoParts<span className="text-brand"> RW</span></span>
          </Link>

          <div className="mx-auto hidden w-full max-w-2xl md:block">{searchBar}</div>

          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <span className="md:hidden"><LanguageSwitcher /></span>
            {(!user || role === 'buyer') && (
              <Link to="/wishlist" aria-label={t('nav.wishlist')} className="hidden min-h-[48px] min-w-[48px] items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 md:inline-flex"><Heart className="h-6 w-6" /></Link>
            )}
            {showCart && (
              <Link to="/cart" aria-label={`${t('nav.cart')} (${count})`} className="relative hidden min-h-[48px] min-w-[48px] items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 md:inline-flex">
                <Cart className="h-6 w-6" />
                {count > 0 && <span className="absolute right-1 top-1 min-w-[18px] rounded-full bg-brand px-1 text-center font-mono text-[10px] font-bold text-white">{count}</span>}
              </Link>
            )}
            {user && <NotificationBell />}
            {user ? (
              <span className="hidden items-center gap-1 md:flex">
                <Link to={roleHome(role)} className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-ink hover:bg-slate-50"><User className="h-5 w-5" />{user.name.split(' ')[0]}</Link>
                <button type="button" onClick={doLogout} className="min-h-[48px] px-2 text-sm font-medium text-slate-500 hover:text-ink">{t('nav.logout')}</button>
              </span>
            ) : (
              <Link to="/login" className="hidden min-h-[48px] items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-ink hover:bg-slate-50 md:inline-flex"><User className="h-5 w-5" />{t('nav.login')}</Link>
            )}
            <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? t('nav.close') : t('nav.menu')}
              className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center text-2xl text-ink md:hidden"><span aria-hidden="true">{open ? '✕' : '☰'}</span></button>
          </div>
        </div>
        <div className="wrap pb-3 md:hidden">{searchBar}</div>
      </div>

      {/* C) Sub-nav (desktop) */}
      <nav className="hidden border-b border-line bg-white md:block" aria-label="Main">
        <div className="wrap flex gap-6">{links.map(([to, label, end]) => <NavLink key={to} to={to} end={!!end} className={sub}>{label}</NavLink>)}</div>
      </nav>

      {open && (
        <nav id="mobile-menu" className="border-b border-line bg-white px-4 py-2 md:hidden" aria-label="Menu">
          <ul className="space-y-1">
            {links.map(([to, label, end]) => <li key={to}><NavLink to={to} end={!!end} className={drawer}>{label}</NavLink></li>)}
            {showCart && <li><NavLink to="/cart" className={drawer}>{t('nav.cart')} ({count})</NavLink></li>}
            {(!user || role === 'buyer') && <li><NavLink to="/wishlist" className={drawer}>{t('nav.wishlist')}</NavLink></li>}
            {user
              ? <li><button type="button" onClick={doLogout} className="btn-outline w-full justify-start">{t('nav.logout')}</button></li>
              : <><li><NavLink to="/login" className={drawer}>{t('nav.login')}</NavLink></li><li><NavLink to="/register" className={drawer}>{t('nav.register')}</NavLink></li></>}
          </ul>
        </nav>
      )}
    </header>
  );
}
