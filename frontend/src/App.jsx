// All routes. Login/Register/Onboarding use their own page; everything else lives inside the Layout (header + bottom nav).
import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Layout from './components/Layout';
import DashboardShell from './components/DashboardShell';
import ProtectedRoute from './components/ProtectedRoute';
import ChatBot from './components/ChatBot';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home';
import Parts from './pages/Parts';
import PartDetails from './pages/PartDetails';
import Identify from './pages/Identify';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import Checkout from './pages/Checkout';
import Pay from './pages/Pay';
import Orders from './pages/Orders';
import OrderDetails from './pages/OrderDetails';
import Receipt from './pages/Receipt';
import Notifications from './pages/Notifications';
import NotFound from './pages/NotFound';

// Buyers never open the dashboards, so their code is downloaded only when a seller or admin visits them.
const SellerOverview = lazy(() => import('./pages/seller/SellerOverview'));
const SellerParts = lazy(() => import('./pages/seller/SellerParts'));
const PartForm = lazy(() => import('./pages/seller/PartForm'));
const SellerOrders = lazy(() => import('./pages/seller/SellerOrders'));
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminWithdrawals = lazy(() => import('./pages/admin/AdminWithdrawals'));
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'));

export default function App() {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  const buyer = ['buyer'];
  return (
    <>
      <Suspense fallback={<p className="p-6 text-center" aria-busy="true">{t('common.loading')}</p>}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/onboarding" element={loading ? <p className="p-6 text-center">{t('common.loading')}</p> : user ? <Onboarding /> : <Login />} />

        <Route element={<Layout />}>
          {/* Public: browsing needs no login */}
          <Route path="/" element={<Home />} />
          <Route path="/parts" element={<Parts />} />
          <Route path="/parts/:id" element={<PartDetails />} />
          <Route path="/identify" element={<Identify />} />

          {/* Buyer (the backend checks the role again) */}
          <Route path="/cart" element={<ProtectedRoute roles={buyer}><Cart /></ProtectedRoute>} />
          <Route path="/wishlist" element={<ProtectedRoute roles={buyer}><Wishlist /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute roles={buyer}><Checkout /></ProtectedRoute>} />
          <Route path="/pay/:checkoutId" element={<ProtectedRoute roles={buyer}><Pay /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute roles={buyer}><Orders /></ProtectedRoute>} />
          <Route path="/receipt/:paymentId" element={<ProtectedRoute roles={['buyer', 'admin']}><Receipt /></ProtectedRoute>} />

          {/* Any logged-in user */}
          <Route path="/orders/:id" element={<ProtectedRoute><OrderDetails /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />

          {/* Seller dashboard */}
          <Route path="/seller" element={<ProtectedRoute roles={['seller']}><DashboardShell kind="seller" /></ProtectedRoute>}>
            <Route index element={<SellerOverview />} />
            <Route path="parts" element={<SellerParts />} />
            <Route path="parts/new" element={<PartForm />} />
            <Route path="parts/:id/edit" element={<PartForm />} />
            <Route path="orders" element={<SellerOrders />} />
          </Route>

          {/* Admin dashboard */}
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><DashboardShell kind="admin" /></ProtectedRoute>}>
            <Route index element={<AdminOverview />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="withdrawals" element={<AdminWithdrawals />} />
            <Route path="categories" element={<AdminCategories />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      </Suspense>
      <ChatBot />
    </>
  );
}
