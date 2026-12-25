import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Star } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatFirestoreDate, submitProductReview } from '../services/firestoreService';
import { formatCurrency, getDiscountPercent, getEffectivePrice } from '../utils/commerce';

export function ProductDetailsPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { products, categories, reviews, addToCart, wishlistIds, toggleWishlist, refreshCatalog, notify } = useStore();
  const { user, profile } = useAuth();

  const product = products.find((p) => p.productId === productId);
  const [selectedImage, setSelectedImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold uppercase text-white mb-3">Product Not Found</h1>
        <p className="text-sm text-[#A1A1AA] mb-6">This item may have been removed or renamed.</p>
        <Link to="/products" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E50920] text-white text-sm font-semibold rounded-lg">
          <ArrowLeft className="w-4 h-4" />
          Back to Products
        </Link>
      </div>
    );
  }

  const gallery = product.galleryImages && product.galleryImages.length > 0 ? product.galleryImages : [product.imageURL];
  const categoryName = categories.find((c) => c.categoryId === product.categoryId)?.name ?? product.categoryId;
  const effective = getEffectivePrice(product.price, product.salePrice);
  const discountPct = getDiscountPercent(product.price, product.salePrice);
  const saved = wishlistIds.includes(product.productId);
  const productReviews = reviews.filter((r) => r.productId === product.productId && r.isApproved);
  const related = products.filter((p) => p.isActive && p.productId !== product.productId && p.categoryId === product.categoryId).slice(0, 3);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify('Please sign in to leave a review.', 'info');
      navigate('/login');
      return;
    }
    if (!user.emailVerified) {
      notify('Please verify your email address before submitting a review.', 'error');
      return;
    }
    if (comment.trim().length < 5) {
      notify('Please write at least 5 characters for your review.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      await submitProductReview({
        productId: product.productId,
        productTitle: product.title,
        userId: user.uid,
        userName: profile?.fullName || user.displayName || 'Customer',
        rating,
        comment: comment.trim(),
      });
      setComment('');
      setRating(5);
      await refreshCatalog();
      notify('Thank you — your review has been published.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 animate-fade-in">
      <Link to="/products" className="inline-flex items-center gap-1.5 text-sm text-[#A1A1AA] hover:text-white mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Back to Products
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#181818] border border-[#292929]">
            <SafeImage
              src={gallery[selectedImage] || product.imageURL}
              alt={product.title}
              loading="eager"
              fallbackLabel={product.title}
              className="w-full h-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {gallery.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`aspect-[4/3] rounded-lg overflow-hidden border transition-colors ${
                    selectedImage === idx ? 'border-[#E50920]' : 'border-[#292929] hover:border-[#404040]'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.title} preview ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-5 bg-[#181818] border border-[#292929] rounded-xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#A1A1AA] mb-2">
              <Link to={`/products?category=${encodeURIComponent(product.categoryId)}`} className="hover:text-white">
                {categoryName}
              </Link>
              <span aria-hidden="true">·</span>
              <span>{product.stockStatus === 'in_stock' ? 'In stock' : product.stockStatus === 'low_stock' ? 'Limited stock' : 'Out of stock'}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-white leading-tight">
              {product.title}
            </h1>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="font-mono text-3xl font-semibold text-white tabular-nums">
              {formatCurrency(effective)}
            </span>
            {discountPct > 0 && (
              <>
                <span className="font-mono text-base text-[#A1A1AA] line-through tabular-nums">
                  {formatCurrency(product.price)}
                </span>
                <span className="text-xs font-semibold text-[#FF263D] tabular-nums">Save {discountPct}%</span>
              </>
            )}
          </div>

          <p className="text-sm text-[#A1A1AA] leading-relaxed">{product.description}</p>

          {(product.fileFormat || product.deliveryNote) && (
            <div className="p-4 rounded-lg bg-[#121212] border border-[#292929] space-y-2 text-xs">
              {product.fileFormat && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#A1A1AA]">Format</span>
                  <span className="text-white font-medium text-right">{product.fileFormat}</span>
                </div>
              )}
              {product.deliveryNote && (
                <div className="flex items-start gap-2 pt-2 border-t border-[#292929] text-[#A1A1AA]">
                  <CheckCircle2 className="w-4 h-4 text-[#E50920] shrink-0 mt-0.5" />
                  <span>{product.deliveryNote}</span>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center border border-[#292929] rounded-lg bg-[#121212] h-11">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-10 h-full flex items-center justify-center text-[#A1A1AA] hover:text-white"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-mono text-sm tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(20, q + 1))}
                aria-label="Increase quantity"
                className="w-10 h-full flex items-center justify-center text-[#A1A1AA] hover:text-white"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stockStatus === 'out_of_stock'}
              onClick={() => addToCart(product, qty)}
              className="flex-1 h-11 px-5 rounded-lg bg-[#E50920] hover:bg-[#FF263D] disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Cart
            </button>

            <button
              type="button"
              onClick={() => void toggleWishlist(product.productId)}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              className={`w-11 h-11 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
                saved ? 'border-[#E50920] text-[#E50920] bg-[#E50920]/10' : 'border-[#292929] text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Heart className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>

          <div className="pt-4 border-t border-[#292929] flex items-center gap-2.5 text-xs text-[#A1A1AA]">
            <ShieldCheck className="w-4 h-4 text-[#E50920] shrink-0" />
            <span>Manual payment verification via Easypaisa, JazzCash, or Bank Transfer.</span>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-16 pt-12 border-t border-[#292929] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide">
            Customer Reviews ({productReviews.length})
          </h2>
          {productReviews.length === 0 ? (
            <div className="p-8 bg-[#121212] border border-[#292929] rounded-xl text-sm text-[#A1A1AA]">
              No reviews yet for this product. Be the first verified customer to share your experience.
            </div>
          ) : (
            productReviews.map((r) => (
              <div key={r.reviewId} className="p-5 bg-[#181818] border border-[#292929] rounded-xl">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-semibold text-white">{r.userName}</span>
                  <span className="text-xs text-[#A1A1AA]">{formatFirestoreDate(r.createdAt)}</span>
                </div>
                <div className="flex items-center gap-0.5 text-[#E50920] mb-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="w-3.5 h-3.5" fill={n <= r.rating ? 'currentColor' : 'none'} />
                  ))}
                </div>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">{r.comment}</p>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-5">
          <form onSubmit={handleReviewSubmit} className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-4">
            <h3 className="text-base font-semibold text-white">Write a Review</h3>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-2">Rating</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`Rate ${n} stars`}
                    className={`p-1.5 rounded-md border transition-colors ${
                      n <= rating ? 'border-[#E50920] text-[#E50920]' : 'border-[#292929] text-[#A1A1AA]'
                    }`}
                  >
                    <Star className="w-4 h-4" fill={n <= rating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="review-comment" className="block text-xs text-[#A1A1AA] mb-2">
                Your Review
              </label>
              <textarea
                id="review-comment"
                rows={4}
                required
                minLength={5}
                maxLength={800}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what you liked about this product..."
                className="w-full p-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 bg-[#E50920] hover:bg-[#FF263D] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#292929]">
          <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide mb-6">
            Related Products
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((p) => (
              <ProductCard key={p.productId} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
