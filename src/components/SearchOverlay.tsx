import { useEffect, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { filterAndSortProducts, formatCurrency, getEffectivePrice } from '../utils/commerce';
import { SafeImage } from './SafeImage';

export function SearchOverlay() {
  const { searchOpen, setSearchOpen, products, categories } = useStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    if (searchOpen) {
      window.addEventListener('keydown', onKey);
    }
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  if (!searchOpen) return null;

  const matches = filterAndSortProducts(products, { search: query }).slice(0, 6);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(`/products${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4">
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-xs"
        onClick={() => setSearchOpen(false)}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search products"
        className="relative z-10 w-full max-w-2xl bg-[#121212] border border-[#292929] rounded-xl overflow-hidden shadow-2xl animate-fade-in"
      >
        <form onSubmit={handleSubmit} className="flex items-center gap-3 px-5 py-4 border-b border-[#292929]">
          <Search className="w-5 h-5 text-[#A1A1AA] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, categories, or tags..."
            aria-label="Search products"
            className="flex-1 bg-transparent text-white placeholder-[#A1A1AA] text-base focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="w-8 h-8 rounded-lg text-[#A1A1AA] hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        <div className="max-h-[60vh] overflow-y-auto p-4">
          {matches.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-white mb-1">No products matched “{query}”</p>
              <p className="text-xs text-[#A1A1AA]">Try searching for wallpaper, template, desk, or graphics.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {matches.map((p) => {
                const cat = categories.find((c) => c.categoryId === p.categoryId)?.name ?? p.categoryId;
                return (
                  <button
                    key={p.productId}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/products/${p.productId}`);
                    }}
                    className="w-full flex items-center gap-4 p-2.5 rounded-lg hover:bg-[#181818] text-left transition-colors"
                  >
                    <SafeImage src={p.imageURL} alt={p.title} className="w-14 h-11 rounded-md object-cover shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{p.title}</p>
                      <p className="text-xs text-[#A1A1AA]">{cat}</p>
                    </div>
                    <span className="font-mono text-sm text-white tabular-nums shrink-0">
                      {formatCurrency(getEffectivePrice(p.price, p.salePrice))}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[#292929] flex items-center justify-between text-xs text-[#A1A1AA]">
          <span>Press Enter to view all results</span>
          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              navigate(`/products${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
            }}
            className="inline-flex items-center gap-1 text-white hover:text-[#FF263D] font-medium"
          >
            Browse catalog
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
