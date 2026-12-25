import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { filterAndSortProducts } from '../utils/commerce';

export function OffersPage() {
  const { products } = useStore();
  const discounted = filterAndSortProducts(products, { onlyOffers: true, sort: 'featured' });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 animate-fade-in">
      <div className="mb-10 max-w-2xl">
        <p className="text-xs uppercase tracking-[0.14em] text-[#FF263D] font-semibold mb-2">Special Offers</p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-white">
          Current Store Discounts
        </h1>
        <p className="text-sm text-[#A1A1AA] mt-2 leading-relaxed">
          Transparent limited-time price reductions across our digital graphics, wallpapers, UI templates, and design packs.
        </p>
      </div>

      {discounted.length === 0 ? (
        <div className="py-20 text-center bg-[#121212] border border-[#292929] rounded-xl">
          <p className="text-white font-medium mb-2">No active discounts right now</p>
          <p className="text-sm text-[#A1A1AA] mb-6">Check back soon or browse our full catalog.</p>
          <Link to="/products" className="px-5 py-2.5 bg-[#E50920] text-white text-sm font-semibold rounded-lg">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {discounted.map((p) => (
            <ProductCard key={p.productId} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
