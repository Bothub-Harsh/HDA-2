import { Outlet } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import CartDrawer from '../components/layout/CartDrawer';
import Footer from '../components/layout/Footer';

export default function StoreLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <Navbar />
      <CartDrawer />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
