import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Star,
  ShoppingBag,
  Heart,
  CheckCircle2,
  ShieldCheck,
  Truck,
  Plus,
  Minus,
  ChevronRight,
} from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/common/ProductCard';
import { ProductDetailSkeleton } from '../components/common/Skeletons';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, relRes] = await Promise.all([
        api.get(`/products/${slug}`),
        api.get(`/products/${slug}/related`),
      ]);
      const data = prodRes.data?.data?.product;
      setProduct(data);
      setSelectedImage(data?.images?.[0]?.url || data?.primaryImage || null);
      setRelated(relRes.data?.data?.products || []);
      setQuantity(1);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Product not found'));
      navigate('/products');
    } finally {
      setLoading(false);
    }
  }, [slug, navigate, toast]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  if (loading || !product) {
    return <ProductDetailSkeleton />;
  }

  const outOfStock = !product.inStock || product.stockQuantity <= 0;
  const wishlisted = isWishlisted(product.id);
  const specsEntries = Object.entries(product.specifications || {});

  const handleAddToCart = async () => {
    if (outOfStock) return;
    setAdding(true);
    try {
      await addToCart(product, quantity);
      toast.success(`Added ${quantity} × ${product.name} to bag`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    try {
      const added = await toggleWishlist(product.id);
      toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      if (err.message === 'AUTH_REQUIRED') {
        toast.info('Please sign in to save items to your wishlist');
        navigate('/login');
      } else {
        toast.error(extractErrorMessage(err));
      }
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await api.post(`/reviews/product/${product.id}`, {
        rating,
        title: reviewTitle.trim() || undefined,
        comment: reviewComment.trim(),
      });
      toast.success('Review published!');
      setReviewTitle('');
      setReviewComment('');
      await loadProduct();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-muted mb-8">
        <Link to="/" className="hover:text-ink">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to="/products" className="hover:text-ink">
          Objects
        </Link>
        {product.category && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to={`/category/${product.category.slug}`} className="hover:text-ink">
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-ink font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Product Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-square rounded-3xl bg-[#F4F3EE] border border-line overflow-hidden">
            {selectedImage ? (
              <img
                src={selectedImage}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted text-sm">
                No Image Available
              </div>
            )}
          </div>

          {product.images?.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImage(img.url)}
                  className={`aspect-square rounded-2xl overflow-hidden border-2 transition-all bg-[#F4F3EE] ${
                    selectedImage === img.url
                      ? 'border-ink ring-2 ring-ink/10'
                      : 'border-line opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={img.altText} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-2">
              {product.category && (
                <Link
                  to={`/category/${product.category.slug}`}
                  className="text-xs font-bold uppercase tracking-widest text-accent"
                >
                  {product.category.name}
                </Link>
              )}
              <span className="text-xs text-muted">SKU: {product.sku}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-ink leading-tight">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-4 mt-3">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      s <= Math.round(product.avgRating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-stone-300'
                    }`}
                  />
                ))}
                <span className="text-sm font-semibold text-ink ml-1">
                  {product.reviewCount > 0 ? Number(product.avgRating).toFixed(1) : 'New'}
                </span>
                <span className="text-xs text-muted">
                  ({product.reviewCount} verified {product.reviewCount === 1 ? 'review' : 'reviews'})
                </span>
              </div>

              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                  outOfStock
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : product.lowStock
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {outOfStock
                  ? 'Out of Stock'
                  : product.lowStock
                  ? `Low Stock (${product.stockQuantity} left)`
                  : `In Stock (${product.stockQuantity} available)`}
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3 pb-4 border-b border-line">
            <span className="text-3xl font-bold text-ink">
              {formatCurrency(product.price)}
            </span>
            {product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price) && (
              <>
                <span className="text-lg text-muted line-through">
                  {formatCurrency(product.compareAtPrice)}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-bold">
                  Save {product.discountPercentage}%
                </span>
              </>
            )}
          </div>

          <p className="text-base text-muted leading-relaxed">{product.description}</p>

          {/* Add to Cart + Wishlist */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <div className="inline-flex items-center justify-between border border-line bg-white rounded-xl px-2 py-1.5 sm:w-36">
              <button
                type="button"
                disabled={quantity <= 1 || outOfStock}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2 text-ink hover:text-accent disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-sm font-bold text-ink">{quantity}</span>
              <button
                type="button"
                disabled={quantity >= product.stockQuantity || outOfStock}
                onClick={() => setQuantity((q) => Math.min(product.stockQuantity, q + 1))}
                className="p-2 text-ink hover:text-accent disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock || adding}
              onClick={handleAddToCart}
              className="flex-1 py-3.5 px-6 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent disabled:bg-stone-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              {outOfStock ? 'Currently Out of Stock' : adding ? 'Adding to Bag...' : 'Add to Bag'}
            </button>

            <button
              type="button"
              onClick={handleWishlist}
              className={`px-4 py-3.5 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                wishlisted
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-line bg-white text-ink hover:border-ink'
              }`}
              aria-label="Toggle wishlist"
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
              <span className="sm:hidden lg:inline">{wishlisted ? 'Saved' : 'Wishlist'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="flex items-center gap-2.5 text-xs text-muted bg-white p-3.5 rounded-xl border border-line">
              <Truck className="w-4 h-4 text-accent shrink-0" />
              <span>Free express shipping above ₹2,999</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-muted bg-white p-3.5 rounded-xl border border-line">
              <ShieldCheck className="w-4 h-4 text-accent shrink-0" />
              <span>2-Year KOVA Hardware Warranty</span>
            </div>
          </div>

          {/* Technical Specifications */}
          {specsEntries.length > 0 && (
            <div className="pt-4">
              <h2 className="text-sm font-bold uppercase tracking-widest text-ink mb-3">
                Technical Specifications
              </h2>
              <div className="bg-white rounded-2xl border border-line overflow-hidden divide-y divide-line">
                {specsEntries.map(([key, value]) => (
                  <div key={key} className="px-4 py-3 flex items-center justify-between gap-4 text-sm">
                    <span className="text-muted font-medium">{key}</span>
                    <span className="text-ink font-semibold text-right">{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-16 pt-12 border-t border-line grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-accent">
              Verified Feedback
            </p>
            <h2 className="text-2xl font-bold text-ink mt-1">Customer Reviews</h2>
            <p className="text-sm text-muted mt-1">
              Only verified buyers who have completed payment for this object can publish a review.
            </p>
          </div>

          {isAuthenticated ? (
            product.viewerContext?.hasReviewed ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-sm text-emerald-900">
                You have already published a verified review for this product. Thank you!
              </div>
            ) : product.viewerContext?.canReview ? (
              <form
                onSubmit={handleSubmitReview}
                className="bg-white rounded-2xl border border-line p-6 space-y-4"
              >
                <h3 className="text-base font-bold text-ink">Write a Verified Review</h3>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1.5">Rating</label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRating(num)}
                        className="p-1"
                        aria-label={`Rate ${num} stars`}
                      >
                        <Star
                          className={`w-6 h-6 ${
                            num <= rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Title</label>
                  <input
                    type="text"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Summary of your experience"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm focus:outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1">Review</label>
                  <textarea
                    required
                    rows={4}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share build quality, sound/feel, and studio usage thoughts..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line text-sm focus:outline-none focus:border-ink"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-3 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-accent disabled:opacity-60 transition-colors"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Verified Review'}
                </button>
              </form>
            ) : (
              <div className="bg-white border border-line rounded-2xl p-5 text-sm text-muted">
                Purchase and complete payment for this item to unlock verified review submission.
              </div>
            )
          ) : (
            <div className="bg-white border border-line rounded-2xl p-5 text-sm text-muted">
              <Link to="/login" className="text-accent font-semibold hover:underline">
                Sign in
              </Link>{' '}
              with a verified purchase account to submit a review.
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {!product.reviews || product.reviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-line p-8 text-center text-sm text-muted">
              No reviews yet for this object. Be the first verified owner to share your thoughts.
            </div>
          ) : (
            product.reviews.map((rev) => (
              <div key={rev.id} className="bg-white rounded-2xl border border-line p-6 space-y-2.5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-muted">{formatDate(rev.createdAt)}</span>
                </div>
                {rev.title && <h4 className="font-bold text-ink">{rev.title}</h4>}
                <p className="text-sm text-muted leading-relaxed">{rev.comment}</p>
                <div className="pt-1 flex items-center gap-2 text-xs">
                  <span className="font-semibold text-ink">{rev.user?.name || 'Customer'}</span>
                  {rev.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified Buyer
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-line">
          <h2 className="text-2xl font-bold text-ink mb-6">Related Studio Objects</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
