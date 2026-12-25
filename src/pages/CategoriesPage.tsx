import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';

export function CategoriesPage() {
  const { categories, products } = useStore();
  const activeCategories = categories.filter((c) => c.isActive);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 animate-fade-in">
      <div className="max-w-2xl mb-10">
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-white">
          Product Categories
        </h1>
        <p className="text-sm text-[#A1A1AA] mt-2 leading-relaxed">
          Browse every lawful digital collection at AB PANEL STORE, from minimalist gaming desk essentials to high-resolution graphics and UI kits.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeCategories.map((cat) => {
          const count = products.filter((p) => p.isActive && p.categoryId === cat.categoryId).length;
          return (
            <Link
              key={cat.categoryId}
              to={`/products?category=${encodeURIComponent(cat.categoryId)}`}
              className="group bg-[#181818] border border-[#292929] hover:border-[#404040] rounded-xl overflow-hidden flex flex-col transition-all hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#121212]">
                <SafeImage
                  src={cat.imageURL}
                  alt={cat.name}
                  fallbackLabel={cat.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-6 flex flex-col flex-1">
                <div className="flex items-center justify-between gap-2 text-xs text-[#A1A1AA] mb-2">
                  <span className="tabular-nums">{count} {count === 1 ? 'product' : 'products'}</span>
                  <ArrowRight className="w-4 h-4 group-hover:text-[#FF263D] group-hover:translate-x-0.5 transition-all" />
                </div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white mb-2">
                  {cat.name}
                </h2>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">{cat.description}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
