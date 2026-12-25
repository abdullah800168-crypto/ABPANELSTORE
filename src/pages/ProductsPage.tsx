import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { filterAndSortProducts, type ProductSort } from '../utils/commerce';

export function ProductsPage() {
  const { products, categories, loadingCatalog } = useStore();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [categoryId, setCategoryId] = useState(params.get('category') ?? 'all');
  const [sort, setSort] = useState<ProductSort>((params.get('sort') as ProductSort) || 'featured');
  const [onlyOffers, setOnlyOffers] = useState(params.get('offers') === '1');

  const filtered = useMemo(
    () =>
      filterAndSortProducts(products, {
        search,
        categoryId,
        sort,
        onlyOffers,
      }),
    [products, search, categoryId, sort, onlyOffers]
  );

  const clearFilters = () => {
    setSearch('');
    setCategoryId('all');
    setSort('featured');
    setOnlyOffers(false);
    setParams({});
  };

  const hasFilters = Boolean(search || categoryId !== 'all' || onlyOffers || sort !== 'featured');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 animate-fade-in">
      <div className="mb-8">
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-white">
          All Products
        </h1>
        <p className="text-sm text-[#A1A1AA] mt-2">
          Showing {filtered.length} {filtered.length === 1 ? 'item' : 'items'} in our digital catalog.
        </p>
      </div>

      {/* Filter bar */}
      <div className="bg-[#121212] border border-[#292929] rounded-xl p-4 mb-8 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, description, or tag..."
            aria-label="Search products"
            className="w-full h-10 pl-10 pr-4 rounded-lg bg-[#181818] border border-[#292929] text-sm text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#E50920]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#A1A1AA] hidden sm:block" />
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-label="Filter by category"
              className="h-10 px-3.5 rounded-lg bg-[#181818] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#E50920]"
            >
              <option value="all">All Categories</option>
              {categories.filter((c) => c.isActive).map((cat) => (
                <option key={cat.categoryId} value={cat.categoryId}>{cat.name}</option>
              ))}
            </select>
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as ProductSort)}
            aria-label="Sort products"
            className="h-10 px-3.5 rounded-lg bg-[#181818] border border-[#292929] text-sm text-white focus:outline-none focus:border-[#E50920]"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="popular">Popular</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={() => setOnlyOffers((v) => !v)}
            aria-pressed={onlyOffers}
            className={`h-10 px-3.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              onlyOffers
                ? 'bg-[#E50920] border-[#E50920] text-white'
                : 'bg-[#181818] border-[#292929] text-[#A1A1AA] hover:text-white'
            }`}
          >
            On Sale Only
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="h-10 px-3 rounded-lg text-xs text-[#A1A1AA] hover:text-white inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {loadingCatalog && products.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 rounded-xl bg-[#181818] border border-[#292929] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center bg-[#121212] border border-[#292929] rounded-xl">
          <p className="text-base font-medium text-white mb-2">No products match your filters</p>
          <p className="text-sm text-[#A1A1AA] mb-6">Try clearing your search term or selecting another category.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-5 py-2.5 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product) => (
            <ProductCard key={product.productId} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
