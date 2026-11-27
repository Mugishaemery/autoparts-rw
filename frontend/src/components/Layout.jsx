// Page frame: top bar + header + sub-nav, page content, footer, and the bottom navigation on phones.
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import BottomNav from './BottomNav';
import OfflineBanner from './OfflineBanner';

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <OfflineBanner />
      <Header />
      <main className="flex-1"><Outlet /></main>
      <Footer />
      <BottomNav />
    </div>
  );
}
