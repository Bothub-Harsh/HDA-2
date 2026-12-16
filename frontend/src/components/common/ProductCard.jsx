import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
import { extractErrorMessage } from '../../services/api';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const toast = useToast();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const outOfStock = !product.inStock || product.stockQuantity <= 0;

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock || adding) return;
    setAdding(true);
    try {
      await addToCart(product, 1);
      toast.success(`Added ${product.name} to bag`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const added = await toggleWishlist(product.id);
      toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      if (err.message === 'AUTH_REQUIRED') {
        toast.info('Sign in to save items to your wishlist');
        navigate('/login');
      } else {
        toast.error(extractErrorMessage(err));
      }
    }
  };

  return (
    <div className="group bg-white rounded-2xl border border-line overflow-hidden flex flex-col transition-all duration-300 hover:shadow-[0_14px_34px_-12px_rgba(17,19,21,0.12)] hover:-translate-y-0.5">
      <Link to={`/products/${product.slug}`} className="relative aspect-[4/3] bg-[#F4F3EE] overflow-hidden block">
        {product.primaryImage ? (
          <img
            src={product.primaryImage}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted text-xs uppercase tracking-widest">
            KOVA Studio
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.discountPercentage > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-accent text-white text-[11px] font-semibold tracking-wide">
              -{product.discountPercentage}%
            </span>
          )}
          {outOfStock ? (
            <span className="px-2.5 py-1 rounded-full bg-ink/85 text-white text-[11px] font-medium">
              Out of Stock
            </span>
          ) : product.lowStock ? (
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-medium">
              Only {product.stockQuantity} left
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${
            wishlisted
              ? 'bg-accent text-white shadow-md'
              : 'bg-white/85 text-ink hover:bg-white hover:scale-105'
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </Link>

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted truncate">
            {product.category?.name || 'Studio Object'}
          </span>
          {product.reviewCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-ink shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {Number(product.avgRating).toFixed(1)}
              <span className="text-muted">({product.reviewCount})</span>
            </span>
          )}
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="text-base font-semibold text-ink leading-snug hover:text-accent transition-colors line-clamp-2"
        >
          {product.name}
        </Link>

        {product.shortDescription && (
          <p className="text-xs text-muted mt-1.5 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-auto pt-4 flex items-center justify-between gap-3">
          <div>
            <span className="text-base font-bold text-ink">
              {formatCurrency(product.price)}
            </span>
            {product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price) && (
              <span className="ml-2 text-xs text-muted line-through">
                {formatCurrency(product.compareAtPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock || adding}
            onClick={handleAddToCart}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-accent disabled:bg-stone-300 disabled:cursor-not-allowed transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {outOfStock ? 'Sold Out' : adding ? 'Adding...' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}
