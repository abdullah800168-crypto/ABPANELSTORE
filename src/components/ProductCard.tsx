import { Heart, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import type { ProductDoc } from '../types/store';
import { formatCurrency, getDiscountPercent, getEffectivePrice } from '../utils/commerce';
import { SafeImage } from './SafeImage';

export function ProductCard({ product }: { product: ProductDoc }) {
  const { addToCart, categories, wishlistIds, toggleWishlist } = useStore();
  const effective = getEffectivePrice(product.price, product.salePrice);
  const discountPct = getDiscountPercent(product.price, product.salePrice);
  const categoryName = categories.find((c) => c.categoryId === product.categoryId)?.name ?? product.categoryId;
  const saved = wishlistIds.includes(product.productId);
  const stockLabel =
    product.stockStatus === 'in_stock'
      ? 'In stock'
      : product.stockStatus === 'low_stock'
        ? 'Limited stock'
        : 'Out of stock';

  return (
    <article className="group flex flex-col h-full bg-[#181818] border border-[#292929] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#404040]">
      <Link to={`/products/${product.productId}`} className="relative block aspect-[4/3] overflow-hidden bg-[#121212]">
        <SafeImage
          src={product.imageURL}
          alt={product.title}
          fallbackLabel={product.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {discountPct > 0 && (
          <span className="absolute top-3 left-3 bg-[#E50920] text-white text-xs font-semibold px-2.5 py-1 rounded-md tabular-nums">
            -{discountPct}%
          </span>
        )}
      </Link>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center gap-2 text-xs text-[#A1A1AA] mb-2">
          <span className="truncate">{categoryName}</span>
          <span aria-hidden="true">·</span>
          <span className={`whitespace-nowrap shrink-0 ${product.stockStatus === 'out_of_stock' ? 'text-[#FF263D]' : 'text-[#A1A1AA]'}`}>
            {stockLabel}
          </span>
        </div>

        <Link to={`/products/${product.productId}`} className="block mb-3">
          <h3 className="text-base font-semibold text-white group-hover:text-[#FF263D] transition-colors line-clamp-2 leading-snug">
            {product.title}
          </h3>
        </Link>

        <div className="mt-auto pt-3 border-t border-[#292929] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="font-mono text-sm font-semibold text-white tabular-nums whitespace-nowrap">
              {formatCurrency(effective)}
            </span>
            {discountPct > 0 && (
              <span className="font-mono text-xs text-[#A1A1AA] line-through tabular-nums whitespace-nowrap">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void toggleWishlist(product.productId)}
              aria-label={saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                saved
                  ? 'border-[#E50920] text-[#E50920] bg-[#E50920]/10'
                  : 'border-[#292929] text-[#A1A1AA] hover:text-white hover:border-[#404040]'
              }`}
            >
              <Heart className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              disabled={product.stockStatus === 'out_of_stock'}
              onClick={() => addToCart(product)}
              aria-label={`Add ${product.title} to cart`}
              className="h-9 px-3 rounded-lg bg-[#E50920] hover:bg-[#FF263D] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
