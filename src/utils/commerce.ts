export type OrderStatus =
  | 'Pending'
  | 'Awaiting Payment'
  | 'Payment Under Review'
  | 'Processing'
  | 'Completed'
  | 'Cancelled'
  | 'Refunded';

export type PaymentStatus = 'Pending' | 'Under Review' | 'Verified' | 'Rejected' | 'Refunded';
export type PaymentMethodName = 'Easypaisa' | 'JazzCash' | 'Bank Transfer';

export interface ProductFilterable {
  productId: string;
  title: string;
  description: string;
  categoryId: string;
  price: number;
  salePrice?: number;
  isFeatured: boolean;
  isPopular?: boolean;
  isActive: boolean;
  tags?: string[];
  createdAtMs?: number;
}

export interface CartEntry {
  productId: string;
  title: string;
  imageURL: string;
  categoryId: string;
  unitPrice: number;
  regularPrice: number;
  quantity: number;
}

export interface CouponInput {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minSpend?: number;
  expiryDate?: string;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
}

export interface CouponResult {
  valid: boolean;
  discount: number;
  message: string;
}

export function getEffectivePrice(price: number, salePrice?: number): number {
  if (typeof salePrice === 'number' && salePrice > 0 && salePrice < price) {
    return salePrice;
  }
  return Math.max(0, price);
}

export function getDiscountPercent(price: number, salePrice?: number): number {
  if (typeof salePrice !== 'number' || salePrice <= 0 || salePrice >= price || price <= 0) {
    return 0;
  }
  return Math.round(((price - salePrice) / price) * 100);
}

export function calculateSubtotal(items: CartEntry[]): number {
  const sum = items.reduce((acc, item) => {
    const qty = Math.max(1, Math.floor(item.quantity));
    return acc + Math.max(0, item.unitPrice) * qty;
  }, 0);
  return Math.round(sum * 100) / 100;
}

export function evaluateCoupon(
  coupon: CouponInput | null | undefined,
  subtotal: number,
  now: Date = new Date()
): CouponResult {
  if (!coupon) {
    return { valid: false, discount: 0, message: 'Coupon code not found.' };
  }
  if (!coupon.isActive) {
    return { valid: false, discount: 0, message: 'This coupon is currently inactive.' };
  }
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discount: 0, message: 'This coupon has reached its usage limit.' };
  }
  if (coupon.expiryDate) {
    const expiry = new Date(coupon.expiryDate);
    if (!Number.isNaN(expiry.getTime()) && expiry.getTime() < now.getTime()) {
      return { valid: false, discount: 0, message: 'This coupon has expired.' };
    }
  }
  if (typeof coupon.minSpend === 'number' && subtotal < coupon.minSpend) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of ${formatCurrency(coupon.minSpend)} required.`,
    };
  }
  if (subtotal <= 0) {
    return { valid: false, discount: 0, message: 'Add items to your cart first.' };
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    const pct = Math.min(100, Math.max(0, coupon.discountValue));
    discount = (subtotal * pct) / 100;
  } else {
    discount = Math.max(0, coupon.discountValue);
  }
  discount = Math.min(subtotal, Math.round(discount * 100) / 100);
  return { valid: true, discount, message: `Coupon ${coupon.code} applied.` };
}

export function calculateOrderTotals(
  items: CartEntry[],
  coupon?: CouponInput | null,
  now: Date = new Date()
): { subtotal: number; discount: number; total: number; couponMessage: string; couponValid: boolean } {
  const subtotal = calculateSubtotal(items);
  if (!coupon) {
    return { subtotal, discount: 0, total: subtotal, couponMessage: '', couponValid: false };
  }
  const result = evaluateCoupon(coupon, subtotal, now);
  const total = Math.max(0, Math.round((subtotal - result.discount) * 100) / 100);
  return {
    subtotal,
    discount: result.discount,
    total,
    couponMessage: result.message,
    couponValid: result.valid,
  };
}

export type ProductSort = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'popular';

export function filterAndSortProducts<T extends ProductFilterable>(
  products: T[],
  options: {
    search?: string;
    categoryId?: string;
    onlyOffers?: boolean;
    onlyFeatured?: boolean;
    sort?: ProductSort;
    includeInactive?: boolean;
  }
): T[] {
  const q = (options.search ?? '').trim().toLowerCase();
  const cat = options.categoryId && options.categoryId !== 'all' ? options.categoryId : null;

  const filtered = products.filter((p) => {
    if (!options.includeInactive && !p.isActive) return false;
    if (cat && p.categoryId !== cat) return false;
    if (options.onlyOffers && getDiscountPercent(p.price, p.salePrice) <= 0) return false;
    if (options.onlyFeatured && !p.isFeatured) return false;
    if (q) {
      const hay = [p.title, p.description, p.categoryId, ...(p.tags ?? [])].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (options.sort ?? 'featured') {
    case 'price-asc':
      sorted.sort((a, b) => getEffectivePrice(a.price, a.salePrice) - getEffectivePrice(b.price, b.salePrice));
      break;
    case 'price-desc':
      sorted.sort((a, b) => getEffectivePrice(b.price, b.salePrice) - getEffectivePrice(a.price, a.salePrice));
      break;
    case 'newest':
      sorted.sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
      break;
    case 'popular':
      sorted.sort((a, b) => Number(Boolean(b.isPopular)) - Number(Boolean(a.isPopular)));
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
      break;
  }
  return sorted;
}

export function formatCurrency(amount: number, currency = 'PKR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency} ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function generateId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6) || 'ID';
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${cleanPrefix}-${ts}-${rand}`;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isValidSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > 500) return false;
  return trimmed.startsWith('https://') || trimmed.startsWith('/src/assets/images/');
}

export function canCustomerCancelOrder(status: OrderStatus): boolean {
  return status === 'Pending' || status === 'Awaiting Payment';
}

export function canCustomerSubmitPayment(status: OrderStatus): boolean {
  return status === 'Pending' || status === 'Awaiting Payment';
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
