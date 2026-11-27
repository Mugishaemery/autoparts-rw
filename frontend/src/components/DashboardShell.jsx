// Dashboard frame (different dashboards per role, FR3): mono label, name, action button, underlined tabs.
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { Wallet } from './Icons';

const tab = ({ isActive }) => `inline-flex min-h-[48px] items-center border-b-2 px-1 text-sm font-semibold ${isActive ? 'border-brand text-brand' : 'border-transparent text-slate-500 hover:text-ink'}`;

export default function DashboardShell({ kind }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const admin = kind === 'admin';
  const tabs = admin
    ? [['/admin', t('admin.tabs.overview'), true], ['/admin/withdrawals', t('admin.tabs.withdrawals')], ['/admin/orders', t('admin.tabs.orders')], ['/admin/users', t('admin.tabs.users')], ['/admin/products', t('admin.tabs.products')], ['/admin/categories', t('admin.tabs.categories')]]
    : [['/seller', t('seller.tabs.overview'), true], ['/seller/parts', t('seller.tabs.parts')], ['/seller/orders', t('seller.tabs.orders')]];

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="wrap flex flex-wrap items-end justify-between gap-4 pt-8">
          <div>
            <p className="meta">{admin ? t('admin.label') : t('seller.label')}</p>
            <h1 className="mt-1 text-2xl font-bold">{user.name}</h1>
          </div>
          {!admin && (
            <div className="flex flex-wrap gap-2">
              <Link to="/seller?withdraw=1" className="btn-outline"><Wallet className="h-5 w-5" />{t('seller.earn.withdraw')}</Link>
              <Link to="/seller/parts/new" className="btn-primary">+ {t('seller.addPart')}</Link>
            </div>
          )}
        </div>
        <nav className="wrap mt-4 flex flex-wrap gap-x-6" aria-label="Dashboard">
          {tabs.map(([to, label, end]) => <NavLink key={to} to={to} end={!!end} className={tab}>{label}</NavLink>)}
        </nav>
      </div>
      <div className="wrap py-8"><Outlet /></div>
    </>
  );
}
