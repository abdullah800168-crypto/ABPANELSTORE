import { useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  adminDeleteBanner,
  adminDeleteCategory,
  adminDeleteProduct,
  adminDeleteReview,
  adminSaveBanner,
  adminSaveCategory,
  adminSaveProduct,
  deleteCoupon,
  formatFirestoreDate,
  saveCoupon,
  uploadImageAsset,
} from '../services/firestoreService';
import type { BannerDoc, CategoryDoc, CouponDoc, ProductDoc } from '../types/store';
import { formatCurrency, generateId, slugify } from '../utils/commerce';

export function AdminProductsView({ onReload }: { onReload: () => Promise<void> }) {
  const { products, categories, refreshCatalog, notify } = useStore();
  const { user } = useAuth();
  const [editing, setEditing] = useState<Partial<ProductDoc> | null>(null);
  const [isNew, setIsNew] = useState(true);
  const [uploading, setUploading] = useState(false);

  const openNew = () => {
    setIsNew(true);
    setEditing({
      productId: generateId('PRD').toLowerCase(),
      title: '',
      description: '',
      categoryId: categories[0]?.categoryId || 'digital-downloads',
      imageURL: '/src/assets/images/cat_digital_graphics_1798184751055.jpg',
      price: 1500,
      salePrice: 0,
      stockStatus: 'in_stock',
      isFeatured: false,
      isPopular: false,
      isActive: true,
      tags: [],
      fileFormat: '',
      deliveryNote: '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !user) return;
    try {
      await adminSaveProduct(
        {
          productId: editing.productId || generateId('PRD').toLowerCase(),
          title: editing.title || 'Untitled Product',
          description: editing.description || 'Digital product.',
          categoryId: editing.categoryId || 'digital-downloads',
          imageURL: editing.imageURL || '',
          galleryImages: editing.imageURL ? [editing.imageURL] : [],
          price: Number(editing.price ?? 0),
          salePrice: Number(editing.salePrice ?? 0) || undefined,
          stockStatus: editing.stockStatus || 'in_stock',
          isFeatured: Boolean(editing.isFeatured),
          isPopular: Boolean(editing.isPopular),
          isActive: editing.isActive !== false,
          tags: editing.tags ?? [],
          deliveryNote: editing.deliveryNote || '',
          fileFormat: editing.fileFormat || '',
        },
        isNew,
        user.uid,
        user.email || ''
      );
      setEditing(null);
      await refreshCatalog();
      await onReload();
      notify(isNew ? 'Product created.' : 'Product updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Manage Products</h1>
          <p className="text-sm text-[#A1A1AA]">{products.length} products in catalog.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">{isNew ? 'Add New Product' : 'Edit Product'}</h2>
            <button type="button" onClick={() => setEditing(null)} className="text-xs text-[#A1A1AA] hover:text-white">Cancel</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Title</label>
              <input
                type="text"
                required
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Category</label>
              <select
                value={editing.categoryId || ''}
                onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white"
              >
                {categories.map((c) => <option key={c.categoryId} value={c.categoryId}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Regular Price (PKR)</label>
              <input
                type="number"
                required
                min={0}
                value={editing.price ?? 0}
                onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Discounted Price (PKR, 0 = none)</label>
              <input
                type="number"
                min={0}
                value={editing.salePrice ?? 0}
                onChange={(e) => setEditing({ ...editing, salePrice: Number(e.target.value) })}
                className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Stock Status</label>
              <select
                value={editing.stockStatus || 'in_stock'}
                onChange={(e) => setEditing({ ...editing, stockStatus: e.target.value as ProductDoc['stockStatus'] })}
                className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white"
              >
                <option value="in_stock">In Stock</option>
                <option value="low_stock">Low Stock</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Image URL or Upload</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editing.imageURL || ''}
                  onChange={(e) => setEditing({ ...editing, imageURL: e.target.value })}
                  className="flex-1 h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-xs text-white"
                />
                <label className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-xs text-white flex items-center gap-1.5 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? '...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploading(true);
                      try {
                        const url = await uploadImageAsset('products', f);
                        setEditing({ ...editing, imageURL: url });
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Upload failed', 'error');
                      } finally {
                        setUploading(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Description</label>
            <textarea
              rows={3}
              required
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full p-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#A1A1AA]">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={Boolean(editing.isFeatured)} onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })} className="accent-[#E50920]" /> Featured</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={Boolean(editing.isPopular)} onChange={(e) => setEditing({ ...editing, isPopular: e.target.checked })} className="accent-[#E50920]" /> Popular</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={editing.isActive !== false} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} className="accent-[#E50920]" /> Active (Visible)</label>
          </div>
          <button type="submit" className="px-5 py-2.5 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg">
            Save Product
          </button>
        </form>
      )}

      <div className="bg-[#181818] border border-[#292929] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-[#A1A1AA] border-b border-[#292929]">
              <tr>
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Category</th>
                <th className="px-5 py-3 font-medium">Price</th>
                <th className="px-5 py-3 font-medium">Stock</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292929]">
              {products.map((p) => (
                <tr key={p.productId}>
                  <td className="px-5 py-3 flex items-center gap-3">
                    <SafeImage src={p.imageURL} alt={p.title} className="w-12 h-9 rounded object-cover shrink-0" />
                    <span className="text-white font-medium truncate max-w-[200px]">{p.title}</span>
                  </td>
                  <td className="px-5 py-3 text-xs text-[#A1A1AA]">{p.categoryId}</td>
                  <td className="px-5 py-3 font-mono text-xs text-white tabular-nums">
                    {formatCurrency(p.salePrice && p.salePrice > 0 ? p.salePrice : p.price)}
                  </td>
                  <td className="px-5 py-3 text-xs text-[#A1A1AA]">{p.stockStatus}</td>
                  <td className="px-5 py-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { setIsNew(false); setEditing(p); }}
                      aria-label={`Edit ${p.title}`}
                      className="p-2 rounded border border-[#292929] text-[#A1A1AA] hover:text-white"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!user) return;
                        await adminDeleteProduct(p.productId, user.uid, user.email || '');
                        await refreshCatalog();
                        await onReload();
                        notify('Product deleted.', 'info');
                      }}
                      aria-label={`Delete ${p.title}`}
                      className="p-2 rounded border border-[#292929] text-[#A1A1AA] hover:text-[#FF263D]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminCategoriesView() {
  const { categories, refreshCatalog, notify } = useStore();
  const { user } = useAuth();
  const [editing, setEditing] = useState<Partial<CategoryDoc> | null>(null);
  const [isNew, setIsNew] = useState(true);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Manage Categories</h1>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setEditing({ name: '', description: '', imageURL: '/src/assets/images/cat_templates_1798184753463.jpg', sortOrder: categories.length + 1, isActive: true });
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#E50920] text-white text-sm font-semibold rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!user) return;
            const slug = slugify(editing.name || 'category');
            await adminSaveCategory(
              {
                categoryId: isNew ? slug || generateId('cat').toLowerCase() : editing.categoryId || slug,
                name: editing.name || 'Category',
                slug,
                description: editing.description || '',
                imageURL: editing.imageURL || '',
                sortOrder: Number(editing.sortOrder ?? 1),
                isActive: editing.isActive !== false,
              },
              isNew,
              user.uid,
              user.email || ''
            );
            setEditing(null);
            await refreshCatalog();
            notify('Category saved.', 'success');
          }}
          className="p-6 bg-[#181818] border border-[#292929] rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <input type="text" required placeholder="Category Name" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
          <input type="text" placeholder="Image URL" value={editing.imageURL || ''} onChange={(e) => setEditing({ ...editing, imageURL: e.target.value })} className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
          <textarea rows={2} placeholder="Description" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="sm:col-span-2 p-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
          <div className="sm:col-span-2 flex gap-3">
            <button type="submit" className="px-5 py-2 bg-[#E50920] text-white text-sm font-semibold rounded-lg">Save</button>
            <button type="button" onClick={() => setEditing(null)} className="px-5 py-2 border border-[#292929] text-[#A1A1AA] text-sm rounded-lg">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div key={cat.categoryId} className="p-4 bg-[#181818] border border-[#292929] rounded-xl flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-white truncate">{cat.name}</p>
              <p className="text-xs text-[#A1A1AA] truncate">{cat.categoryId}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={() => { setIsNew(false); setEditing(cat); }} aria-label={`Edit ${cat.name}`} className="p-2 rounded border border-[#292929] text-[#A1A1AA] hover:text-white"><Pencil className="w-3.5 h-3.5" /></button>
              <button
                type="button"
                onClick={async () => {
                  if (!user) return;
                  await adminDeleteCategory(cat.categoryId, user.uid, user.email || '');
                  await refreshCatalog();
                  notify('Category deleted.', 'info');
                }}
                aria-label={`Delete ${cat.name}`}
                className="p-2 rounded border border-[#292929] text-[#A1A1AA] hover:text-[#FF263D]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCouponsView({ coupons, onReload }: { coupons: CouponDoc[]; onReload: () => Promise<void> }) {
  const { notify } = useStore();
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState(10);
  const [minSpend, setMinSpend] = useState(0);
  const [usageLimit, setUsageLimit] = useState(100);
  const [expiryDate, setExpiryDate] = useState('');

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Manage Coupons</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await saveCoupon({ code, discountType, discountValue, minSpend, usageLimit, usedCount: 0, expiryDate, isActive: true }, true);
          setCode('');
          await onReload();
          notify('Coupon created.', 'success');
        }}
        className="p-6 bg-[#181818] border border-[#292929] rounded-xl grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <input type="text" required placeholder="CODE (e.g. SAVE15)" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] font-mono text-sm text-white uppercase" />
        <select value={discountType} onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')} className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white">
          <option value="percentage">Percentage (%)</option>
          <option value="fixed">Fixed Amount (PKR)</option>
        </select>
        <input type="number" min={1} required placeholder="Value" value={discountValue} onChange={(e) => setDiscountValue(Number(e.target.value))} className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] font-mono text-sm text-white" />
        <input type="number" min={0} placeholder="Min Spend" value={minSpend} onChange={(e) => setMinSpend(Number(e.target.value))} className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] font-mono text-sm text-white" />
        <input type="number" min={0} placeholder="Usage Limit" value={usageLimit} onChange={(e) => setUsageLimit(Number(e.target.value))} className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] font-mono text-sm text-white" />
        <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
        <button type="submit" className="sm:col-span-3 justify-self-start px-5 py-2.5 bg-[#E50920] text-white text-sm font-semibold rounded-lg">Create Coupon</button>
      </form>
      <div className="bg-[#181818] border border-[#292929] rounded-xl divide-y divide-[#292929]">
        {coupons.length === 0 ? <p className="p-8 text-sm text-[#A1A1AA] text-center">No coupons configured yet.</p> : coupons.map((c) => (
          <div key={c.code} className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-mono text-sm font-semibold text-white">{c.code}</p>
              <p className="text-xs text-[#A1A1AA]">
                {c.discountType === 'percentage' ? `${c.discountValue}% off` : formatCurrency(c.discountValue)} · Used {c.usedCount}/{c.usageLimit || '∞'}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await deleteCoupon(c.code);
                await onReload();
                notify('Coupon deleted.', 'info');
              }}
              className="p-2 rounded border border-[#292929] text-[#A1A1AA] hover:text-[#FF263D]"
              aria-label={`Delete coupon ${c.code}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminBannersView() {
  const { banners, refreshCatalog, notify } = useStore();
  const { user } = useAuth();
  const [editing, setEditing] = useState<Partial<BannerDoc> | null>(null);
  const [isNew, setIsNew] = useState(true);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Manage Banners</h1>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setEditing({ bannerId: generateId('bnr').toLowerCase(), headline: '', subtitle: '', ctaText: 'Explore Products', ctaLink: '/products', imageURL: '/src/assets/images/hero_ab_panel_store_1798184749757.jpg', isActive: true, sortOrder: 1 });
          }}
          className="px-4 py-2 bg-[#E50920] text-white text-sm font-semibold rounded-lg"
        >
          Add Banner
        </button>
      </div>
      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!user) return;
            await adminSaveBanner(
              {
                bannerId: editing.bannerId || generateId('bnr').toLowerCase(),
                headline: editing.headline || 'Welcome to AB Panel Store',
                subtitle: editing.subtitle || '',
                ctaText: editing.ctaText || 'Explore Products',
                ctaLink: editing.ctaLink || '/products',
                imageURL: editing.imageURL || '',
                isActive: editing.isActive !== false,
                sortOrder: Number(editing.sortOrder ?? 1),
              },
              isNew,
              user.uid,
              user.email || ''
            );
            setEditing(null);
            await refreshCatalog();
            notify('Banner saved.', 'success');
          }}
          className="p-6 bg-[#181818] border border-[#292929] rounded-xl space-y-3"
        >
          <input type="text" required placeholder="Headline" value={editing.headline || ''} onChange={(e) => setEditing({ ...editing, headline: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
          <input type="text" placeholder="Subtitle" value={editing.subtitle || ''} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="text" placeholder="CTA Text" value={editing.ctaText || ''} onChange={(e) => setEditing({ ...editing, ctaText: e.target.value })} className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
            <input type="text" placeholder="CTA Link (/products)" value={editing.ctaLink || ''} onChange={(e) => setEditing({ ...editing, ctaLink: e.target.value })} className="h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
          </div>
          <input type="text" required placeholder="Image URL" value={editing.imageURL || ''} onChange={(e) => setEditing({ ...editing, imageURL: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-[#292929] text-sm text-white" />
          <div className="flex gap-3">
            <button type="submit" className="px-5 py-2 bg-[#E50920] text-white text-sm font-semibold rounded-lg">Save Banner</button>
            <button type="button" onClick={() => setEditing(null)} className="px-5 py-2 border border-[#292929] text-[#A1A1AA] text-sm rounded-lg">Cancel</button>
          </div>
        </form>
      )}
      <div className="space-y-3">
        {banners.length === 0 ? <p className="p-8 bg-[#181818] border border-[#292929] rounded-xl text-sm text-[#A1A1AA] text-center">No custom banners created. The default hero artwork is active.</p> : banners.map((b) => (
          <div key={b.bannerId} className="p-4 bg-[#181818] border border-[#292929] rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <SafeImage src={b.imageURL} alt={b.headline} className="w-20 h-12 rounded object-cover shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold text-white truncate">{b.headline}</p>
                <p className="text-xs text-[#A1A1AA]">{b.isActive ? 'Active' : 'Inactive'}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setIsNew(false); setEditing(b); }} className="p-2 rounded border border-[#292929] text-[#A1A1AA] hover:text-white"><Pencil className="w-3.5 h-3.5" /></button>
              <button
                type="button"
                onClick={async () => {
                  if (!user) return;
                  await adminDeleteBanner(b.bannerId, user.uid, user.email || '');
                  await refreshCatalog();
                  notify('Banner deleted.', 'info');
                }}
                className="p-2 rounded border border-[#292929] text-[#A1A1AA] hover:text-[#FF263D]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminReviewsView() {
  const { reviews, refreshCatalog, notify } = useStore();
  const { user } = useAuth();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-white">Manage Reviews</h1>
      <div className="bg-[#181818] border border-[#292929] rounded-xl divide-y divide-[#292929]">
        {reviews.length === 0 ? (
          <p className="p-10 text-sm text-[#A1A1AA] text-center">No customer reviews submitted yet.</p>
        ) : (
          reviews.map((r) => (
            <div key={r.reviewId} className="p-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white">{r.userName} · {r.rating}/5 stars</p>
                <p className="text-xs text-[#A1A1AA] mb-1">{r.productTitle || r.productId} · {formatFirestoreDate(r.createdAt)}</p>
                <p className="text-sm text-white/90">{r.comment}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (!user) return;
                  await adminDeleteReview(r.reviewId, user.uid, user.email || '');
                  await refreshCatalog();
                  notify('Review deleted.', 'info');
                }}
                className="p-2 rounded border border-[#292929] text-[#A1A1AA] hover:text-[#FF263D] shrink-0"
                aria-label="Delete review"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
