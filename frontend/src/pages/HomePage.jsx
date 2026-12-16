import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Search,
  Sparkles,
  ShieldCheck,
  Truck,
  Award,
  Mail,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import ProductCard from '../components/common/ProductCard';
import { ProductGridSkeleton } from '../components/common/Skeletons';
import { useToast } from '../context/ToastContext';

export default function HomePage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      setLoading(true);
      try {
        const [catRes, featRes, trendRes, bestRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products?featured=true&limit=4'),
          api.get('/products?trending=true&limit=4'),
          api.get('/products?bestseller=true&limit=4'),
        ]);
        if (!active) return;
        setCategories(catRes.data?.data?.categories || []);
        setFeatured(featRes.data?.data || []);
        setTrending(trendRes.data?.data || []);
        setBestsellers(bestRes.data?.data || []);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Failed to load catalog'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, [toast]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await api.post('/newsletter/subscribe', { email: newsletterEmail });
      toast.success(res.data?.message || 'Subscribed to KOVA Dispatch!');
      setNewsletterEmail('');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#ECE9E1] border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6 z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur border border-line text-xs font-semibold uppercase tracking-widest text-ink">
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              Edition 04 — Studio Architecture
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-ink leading-[1.08]">
              Objects built for{' '}
              <span className="font-serif italic font-normal text-accent">focused</span>{' '}
              living.
            </h1>

            <p className="text-base sm:text-lg text-muted max-w-xl leading-relaxed">
              Precision acoustic hardware, tactile CNC aluminum keyboards, and architectural
              lighting—crafted to bring clarity and permanence to your daily studio.
            </p>

            {/* Hero Search Bar */}
            <form onSubmit={handleHeroSearch} className="max-w-lg flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search headphones, mechanical keyboards, lamps..."
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-ink shadow-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-3.5 rounded-2xl bg-ink text-white text-sm font-semibold hover:bg-accent transition-colors shrink-0 shadow-sm"
              >
                Search
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent transition-colors"
              >
                Explore Collection
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/category/acoustic-audio"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-line text-sm font-semibold text-ink hover:border-ink transition-colors"
              >
                Shop Acoustic Audio
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden border border-line shadow-2xl aspect-[16/10] bg-white">
              <img
                src="/api/uploads/local/seed/hero-banner.jpg"
                alt="KOVA Studio Workspace Collection"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-72 bg-white/92 backdrop-blur-md p-4 rounded-2xl border border-line shadow-lg">
                <p className="text-[11px] font-bold uppercase tracking-wider text-accent">
                  Featured Pairing
                </p>
                <p className="text-sm font-semibold text-ink mt-0.5">
                  Reference ANC-01 &amp; Tactile-75
                </p>
                <Link
                  to="/products/kova-reference-anc-01-headphones"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-accent mt-1.5"
                >
                  Inspect Studio Specs <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-accent">
              Curated Disciplines
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/products"
            className="text-sm font-semibold text-ink hover:text-accent inline-flex items-center gap-1"
          >
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group bg-white rounded-2xl border border-line overflow-hidden hover:border-ink transition-all hover:shadow-md"
            >
              <div className="aspect-[4/3] bg-[#F4F3EE] overflow-hidden">
                {cat.imageUrl && (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                )}
              </div>
              <div className="p-4">
                <h3 className="text-sm font-bold text-ink group-hover:text-accent transition-colors">
                  {cat.name}
                </h3>
                <p className="text-xs text-muted mt-0.5">{cat.productCount || 0} Objects</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-accent">
              Studio Highlights
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">
              Featured Objects
            </h2>
          </div>
          <Link
            to="/products?sort=newest"
            className="text-sm font-semibold text-ink hover:text-accent inline-flex items-center gap-1"
          >
            Shop all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Editorial Promotional Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="rounded-3xl overflow-hidden bg-ink text-white grid grid-cols-1 lg:grid-cols-12 border border-line shadow-xl">
          <div className="lg:col-span-5 p-8 sm:p-12 flex flex-col justify-center space-y-5">
            <span className="inline-block w-fit px-3 py-1 rounded-full bg-accent/20 text-amber-300 text-xs font-semibold uppercase tracking-widest">
              Limited Studio Offer
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
              Upgrade your evening desk ritual.
            </h2>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed">
              Save 20% (up to ₹5,000) on flagship workspace builds above ₹15,000 with coupon
              code <span className="font-mono font-bold text-white">STUDIO20</span> at checkout.
            </p>
            <div className="pt-2">
              <Link
                to="/products?sort=popular"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors"
              >
                Shop Workspace Series
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-7 min-h-[260px] lg:min-h-[380px] relative">
            <img
              src="/api/uploads/local/seed/promo-dusk.jpg"
              alt="KOVA Dusk Workspace"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Trending & Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
        <div>
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-accent">
                In High Demand
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">
                Trending Now
              </h2>
            </div>
            <Link
              to="/products?trending=true"
              className="text-sm font-semibold text-ink hover:text-accent inline-flex items-center gap-1"
            >
              See trending <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {loading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trending.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-accent">
                Community Favorites
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">
                Best-Selling Hardware
              </h2>
            </div>
            <Link
              to="/products?sort=popular"
              className="text-sm font-semibold text-ink hover:text-accent inline-flex items-center gap-1"
            >
              View best sellers <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {loading ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {bestsellers.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Craft & Security Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Award,
              title: 'Machined Longevity',
              desc: 'Bead-blasted aluminum, oiled American walnut, and repairable modular electronics backed by a 2-year warranty.',
            },
            {
              icon: Truck,
              title: 'Insured Express Delivery',
              desc: 'Complimentary tracked courier delivery on orders over ₹2,999 with real-time order milestones.',
            },
            {
              icon: ShieldCheck,
              title: 'Verified Razorpay Security',
              desc: 'End-to-end encrypted checkout with cryptographic HMAC signature verification and zero card storage.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="bg-white rounded-2xl border border-line p-6 flex items-start gap-4"
              >
                <div className="w-11 h-11 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-ink">{pillar.title}</h3>
                  <p className="text-sm text-muted mt-1 leading-relaxed">{pillar.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Newsletter Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="bg-white rounded-3xl border border-line p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="max-w-lg space-y-2 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-accent">
              <Mail className="w-4 h-4" />
              KOVA Studio Dispatch
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink">
              Receive early access to small-batch drops.
            </h2>
            <p className="text-sm text-muted">
              No noise—just industrial design notes, firmware updates, and private studio releases.
            </p>
          </div>

          <form
            onSubmit={handleNewsletter}
            className="w-full max-w-md flex flex-col sm:flex-row gap-3"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="you@studio.com"
              className="flex-1 px-4 py-3.5 rounded-xl bg-canvas border border-line text-sm focus:outline-none focus:border-ink"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="px-6 py-3.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent disabled:opacity-60 transition-colors shrink-0"
            >
              {subscribing ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
