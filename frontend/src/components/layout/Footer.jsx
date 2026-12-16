import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw } from 'lucide-react';
import Logo from '../common/Logo';

export default function Footer() {
  return (
    <footer className="bg-ink text-white mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          <div className="space-y-4">
            <Logo dark />
            <p className="text-sm text-white/65 leading-relaxed max-w-xs">
              Architectural everyday objects, precision acoustic hardware, and tactile workspace
              tools designed for quiet longevity.
            </p>
            <div className="flex items-center gap-3 pt-1 text-xs text-white/60">
              <span className="px-2.5 py-1 rounded border border-white/15">Razorpay Secured</span>
              <span className="px-2.5 py-1 rounded border border-white/15">AWS S3 Ready</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white/50 mb-4">
              Collections
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link to="/products" className="hover:text-accent transition-colors">
                  All Studio Objects
                </Link>
              </li>
              <li>
                <Link to="/category/acoustic-audio" className="hover:text-accent transition-colors">
                  Acoustic Audio
                </Link>
              </li>
              <li>
                <Link to="/category/deskware-keyboards" className="hover:text-accent transition-colors">
                  Deskware &amp; Keyboards
                </Link>
              </li>
              <li>
                <Link to="/category/architectural-lighting" className="hover:text-accent transition-colors">
                  Architectural Lighting
                </Link>
              </li>
              <li>
                <Link to="/category/carry-leather" className="hover:text-accent transition-colors">
                  Carry &amp; Leather
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white/50 mb-4">
              Customer Care
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link to="/account" className="hover:text-accent transition-colors">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/account/orders" className="hover:text-accent transition-colors">
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link to="/account/wishlist" className="hover:text-accent transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-accent transition-colors">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-accent transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white/50">
              Studio Guarantees
            </h4>
            <div className="space-y-3 text-sm text-white/75">
              <div className="flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-accent shrink-0" />
                <span>Free insured shipping above ₹2,999</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
                <span>2-Year Hardware Craft Warranty</span>
              </div>
              <div className="flex items-center gap-2.5">
                <RotateCcw className="w-4 h-4 text-accent shrink-0" />
                <span>14-Day Studio Trial &amp; Returns</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50">
          <p>© {new Date().getFullYear()} KOVA Studio Objects. Built for production AWS deployment.</p>
          <p>PostgreSQL • Amazon S3 • Razorpay Verified Checkout</p>
        </div>
      </div>
    </footer>
  );
}
