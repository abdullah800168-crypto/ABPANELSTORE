import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import { DEFAULT_CATEGORIES, DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from '../data/seedCatalog';
import type {
  AdminLogDoc,
  BannerDoc,
  CategoryDoc,
  CouponDoc,
  NotificationDoc,
  OrderDoc,
  OrderItem,
  OrderStatusEvent,
  PaymentDoc,
  ProductDoc,
  ReviewDoc,
  StoreSettingsDoc,
  SupportTicketDoc,
  TicketCategory,
  TicketMessageDoc,
  TicketStatus,
  TransactionDoc,
  UserProfile,
} from '../types/store';
import { generateId, type OrderStatus, type PaymentMethodName, sanitizeText } from '../utils/commerce';

export function formatFirestoreDate(value: unknown): string {
  if (!value) return 'Just now';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  if (typeof value === 'string') {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }
  }
  return '—';
}

export function timestampToMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'object' && value !== null && 'toMillis' in value && typeof (value as { toMillis: () => number }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const d = Date.parse(value);
    return Number.isNaN(d) ? 0 : d;
  }
  return 0;
}

// ---------- Storage Uploads ----------
export async function uploadImageAsset(folder: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files (JPG, PNG, WebP, GIF) are allowed.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(storage, `${folder}/${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

// ---------- Public Store Reads ----------
export async function fetchPublicCatalog(): Promise<{
  products: ProductDoc[];
  categories: CategoryDoc[];
  banners: BannerDoc[];
  reviews: ReviewDoc[];
  settings: StoreSettingsDoc;
  hasFirestoreProducts: boolean;
}> {
  try {
    const [prodSnap, catSnap, bannerSnap, revSnap, settingsSnap] = await Promise.all([
      getDocs(query(collection(db, 'products'), limit(100))),
      getDocs(query(collection(db, 'categories'), limit(50))),
      getDocs(query(collection(db, 'banners'), limit(20))),
      getDocs(query(collection(db, 'reviews'), limit(60))),
      getDoc(doc(db, 'settings', 'public')),
    ]);

    const products: ProductDoc[] = prodSnap.docs.map((d) => {
      const data = d.data() as ProductDoc;
      return { ...data, productId: d.id, createdAtMs: timestampToMs(data.createdAt) };
    });

    const categories: CategoryDoc[] = catSnap.docs
      .map((d) => ({ ...(d.data() as CategoryDoc), categoryId: d.id }))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

    const banners: BannerDoc[] = bannerSnap.docs
      .map((d) => ({ ...(d.data() as BannerDoc), bannerId: d.id }))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

    const reviews: ReviewDoc[] = revSnap.docs
      .map((d) => ({ ...(d.data() as ReviewDoc), reviewId: d.id }))
      .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));

    const settings: StoreSettingsDoc = settingsSnap.exists()
      ? { ...DEFAULT_SETTINGS, ...(settingsSnap.data() as StoreSettingsDoc) }
      : DEFAULT_SETTINGS;

    return {
      products: products.length > 0 ? products : DEFAULT_PRODUCTS,
      categories: categories.length > 0 ? categories : DEFAULT_CATEGORIES,
      banners,
      reviews,
      settings,
      hasFirestoreProducts: products.length > 0,
    };
  } catch (error) {
    console.warn('Catalog fallback:', error);
    return {
      products: DEFAULT_PRODUCTS,
      categories: DEFAULT_CATEGORIES,
      banners: [],
      reviews: [],
      settings: DEFAULT_SETTINGS,
      hasFirestoreProducts: false,
    };
  }
}

// ---------- Admin Audit Log ----------
export async function recordAdminLog(
  actorUid: string,
  actorEmail: string,
  action: string,
  target: string,
  details?: string
): Promise<void> {
  const logId = generateId('LOG');
  try {
    await setDoc(doc(db, 'adminLogs', logId), {
      logId,
      actorUid,
      actorEmail: sanitizeText(actorEmail, 200),
      action: sanitizeText(action, 100),
      target: sanitizeText(target, 200),
      details: details ? sanitizeText(details, 600) : '',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `adminLogs/${logId}`);
  }
}

// ---------- Seed Starter Catalog (Explicit Admin Action Only) ----------
export async function seedStarterCatalog(actorUid: string, actorEmail: string): Promise<void> {
  const batch = writeBatch(db);
  for (const cat of DEFAULT_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.categoryId), {
      categoryId: cat.categoryId,
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      imageURL: cat.imageURL,
      sortOrder: cat.sortOrder ?? 1,
      isActive: true,
      createdAt: serverTimestamp(),
    });
  }
  for (const prod of DEFAULT_PRODUCTS) {
    batch.set(doc(db, 'products', prod.productId), {
      productId: prod.productId,
      title: prod.title,
      description: prod.description,
      categoryId: prod.categoryId,
      imageURL: prod.imageURL,
      galleryImages: prod.galleryImages ?? [prod.imageURL],
      price: prod.price,
      ...(prod.salePrice ? { salePrice: prod.salePrice } : {}),
      stockStatus: prod.stockStatus,
      isFeatured: prod.isFeatured,
      isPopular: Boolean(prod.isPopular),
      isActive: true,
      tags: prod.tags ?? [],
      deliveryNote: prod.deliveryNote ?? '',
      fileFormat: prod.fileFormat ?? '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  batch.set(doc(db, 'settings', 'public'), {
    ...DEFAULT_SETTINGS,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
    await recordAdminLog(actorUid, actorEmail, 'SEED_CATALOG', 'categories/products/settings', 'Loaded starter digital catalog.');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}

// ---------- User Notifications ----------
export async function createNotification(input: {
  userId: string;
  title: string;
  message: string;
  type: NotificationDoc['type'];
  link?: string;
}): Promise<void> {
  const notificationId = generateId('NTF');
  try {
    await setDoc(doc(db, 'notifications', notificationId), {
      notificationId,
      userId: input.userId,
      title: sanitizeText(input.title, 120),
      message: sanitizeText(input.message, 500),
      type: input.type,
      link: input.link ? sanitizeText(input.link, 200) : '/dashboard',
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${notificationId}`);
  }
}

export async function fetchUserNotifications(userId: string): Promise<NotificationDoc[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('userId', '==', userId), limit(50))
    );
    return snap.docs
      .map((d) => ({ ...(d.data() as NotificationDoc), notificationId: d.id }))
      .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

// ---------- Coupons ----------
export async function fetchCouponByCode(rawCode: string): Promise<CouponDoc | null> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (code.length < 3 || code.length > 32) return null;
  try {
    const snap = await getDoc(doc(db, 'coupons', code));
    if (!snap.exists()) return null;
    return snap.data() as CouponDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `coupons/${code}`);
  }
}

export async function saveCoupon(coupon: Omit<CouponDoc, 'createdAt'>, isNew: boolean): Promise<void> {
  const code = coupon.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  try {
    if (isNew) {
      await setDoc(doc(db, 'coupons', code), {
        code,
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue),
        minSpend: Number(coupon.minSpend ?? 0),
        expiryDate: sanitizeText(coupon.expiryDate ?? '', 40),
        usageLimit: Number(coupon.usageLimit ?? 0),
        usedCount: 0,
        isActive: coupon.isActive,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'coupons', code), {
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue),
        minSpend: Number(coupon.minSpend ?? 0),
        expiryDate: sanitizeText(coupon.expiryDate ?? '', 40),
        usageLimit: Number(coupon.usageLimit ?? 0),
        isActive: coupon.isActive,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `coupons/${code}`);
  }
}

export async function deleteCoupon(code: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${code}`);
  }
}

// ---------- Orders ----------
export async function createCustomerOrder(input: {
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  total: number;
  paymentMethod: PaymentMethodName;
}): Promise<string> {
  const orderId = generateId('ORD');
  const nowIso = new Date().toISOString();
  const initialEvent: OrderStatusEvent = {
    status: 'Awaiting Payment',
    note: `Order placed with ${input.paymentMethod}. Waiting for payment reference submission.`,
    at: nowIso,
  };
  try {
    await setDoc(doc(db, 'orders', orderId), {
      orderId,
      userId: input.userId,
      customerName: sanitizeText(input.customerName, 100),
      customerEmail: sanitizeText(input.customerEmail, 200),
      customerPhone: sanitizeText(input.customerPhone ?? '', 40),
      items: input.items.slice(0, 30),
      subtotal: Math.max(0, input.subtotal),
      discount: Math.max(0, input.discount),
      ...(input.couponCode ? { couponCode: sanitizeText(input.couponCode.toUpperCase(), 40) } : {}),
      total: Math.max(0, input.total),
      paymentMethod: input.paymentMethod,
      paymentStatus: 'Pending',
      orderStatus: 'Awaiting Payment',
      statusHistory: [initialEvent],
      internalNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: input.userId,
      title: `Order ${orderId} created`,
      message: `Please complete your ${input.paymentMethod} transfer and submit the reference ID to start review.`,
      type: 'order',
      link: `/dashboard/orders/${orderId}`,
    });
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }
}

export async function fetchCustomerOrders(userId: string): Promise<OrderDoc[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'orders'), where('userId', '==', userId), limit(100))
    );
    return snap.docs
      .map((d) => ({ ...(d.data() as OrderDoc), orderId: d.id }))
      .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchOrderById(orderId: string): Promise<OrderDoc | null> {
  try {
    const snap = await getDoc(doc(db, 'orders', orderId));
    if (!snap.exists()) return null;
    return { ...(snap.data() as OrderDoc), orderId: snap.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `orders/${orderId}`);
  }
}

export async function submitManualPayment(input: {
  orderId: string;
  userId: string;
  customerName: string;
  method: PaymentMethodName;
  transactionReference: string;
  amount: number;
  proofURL?: string;
  existingHistory?: OrderStatusEvent[];
}): Promise<string> {
  const paymentId = generateId('PAY');
  const nextHistory: OrderStatusEvent[] = [
    ...(input.existingHistory ?? []).slice(-28),
    {
      status: 'Payment Under Review',
      note: `Submitted ${input.method} reference ${sanitizeText(input.transactionReference, 100)}.`,
      at: new Date().toISOString(),
    },
  ];
  try {
    await setDoc(doc(db, 'payments', paymentId), {
      paymentId,
      orderId: input.orderId,
      userId: input.userId,
      customerName: sanitizeText(input.customerName, 100),
      method: input.method,
      transactionReference: sanitizeText(input.transactionReference, 100),
      proofURL: sanitizeText(input.proofURL ?? '', 500),
      amount: Math.max(1, input.amount),
      verificationStatus: 'Under Review',
      adminNote: '',
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'orders', input.orderId), {
      orderStatus: 'Payment Under Review',
      paymentStatus: 'Under Review',
      statusHistory: nextHistory,
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: input.userId,
      title: 'Payment submitted for review',
      message: `Reference ${sanitizeText(input.transactionReference, 100)} for order ${input.orderId} is awaiting manual admin verification.`,
      type: 'payment',
      link: `/dashboard/orders/${input.orderId}`,
    });
    return paymentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `payments/${paymentId}`);
  }
}

export async function cancelCustomerOrder(order: OrderDoc): Promise<void> {
  const nextHistory: OrderStatusEvent[] = [
    ...(order.statusHistory ?? []).slice(-28),
    { status: 'Cancelled', note: 'Cancelled by customer.', at: new Date().toISOString() },
  ];
  try {
    await updateDoc(doc(db, 'orders', order.orderId), {
      orderStatus: 'Cancelled',
      statusHistory: nextHistory,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.orderId}`);
  }
}

export async function fetchCustomerPayments(userId: string): Promise<PaymentDoc[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'payments'), where('userId', '==', userId), limit(100))
    );
    return snap.docs
      .map((d) => ({ ...(d.data() as PaymentDoc), paymentId: d.id }))
      .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

export async function fetchCustomerTransactions(userId: string): Promise<TransactionDoc[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'transactions'), where('userId', '==', userId), limit(100))
    );
    return snap.docs
      .map((d) => ({ ...(d.data() as TransactionDoc), transactionId: d.id }))
      .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'transactions');
  }
}

// ---------- Reviews ----------
export async function submitProductReview(input: {
  productId: string;
  productTitle: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
}): Promise<string> {
  const reviewId = generateId('REV');
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      reviewId,
      productId: input.productId,
      productTitle: sanitizeText(input.productTitle, 120),
      userId: input.userId,
      userName: sanitizeText(input.userName, 80),
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      comment: sanitizeText(input.comment, 800),
      isApproved: true,
      createdAt: serverTimestamp(),
    });
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
  }
}

// ---------- Wishlists ----------
export async function fetchWishlistIds(userId: string): Promise<string[]> {
  try {
    const snap = await getDocs(query(collection(db, 'wishlists', userId, 'items'), limit(100)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `wishlists/${userId}/items`);
  }
}

export async function toggleWishlistItem(userId: string, productId: string, saved: boolean): Promise<void> {
  const itemRef = doc(db, 'wishlists', userId, 'items', productId);
  try {
    if (saved) {
      await deleteDoc(itemRef);
    } else {
      await setDoc(itemRef, { productId, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wishlists/${userId}/items/${productId}`);
  }
}

// ---------- Support Tickets ----------
export async function createSupportTicket(input: {
  userId: string;
  userName: string;
  userEmail: string;
  category: TicketCategory;
  subject: string;
  description: string;
}): Promise<string> {
  const ticketId = generateId('TKT');
  try {
    await setDoc(doc(db, 'supportTickets', ticketId), {
      ticketId,
      userId: input.userId,
      userName: sanitizeText(input.userName, 100),
      userEmail: sanitizeText(input.userEmail, 200),
      category: input.category,
      subject: sanitizeText(input.subject, 160),
      description: sanitizeText(input.description, 2000),
      status: 'Open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: input.userId,
      title: `Support ticket ${ticketId} opened`,
      message: `Subject: ${sanitizeText(input.subject, 100)}`,
      type: 'support',
      link: '/dashboard/support',
    });
    return ticketId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `supportTickets/${ticketId}`);
  }
}

export async function fetchCustomerTickets(userId: string): Promise<SupportTicketDoc[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'supportTickets'), where('userId', '==', userId), limit(50))
    );
    return snap.docs
      .map((d) => ({ ...(d.data() as SupportTicketDoc), ticketId: d.id }))
      .sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'supportTickets');
  }
}

export async function fetchTicketMessages(ticketId: string): Promise<TicketMessageDoc[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'supportTickets', ticketId, 'messages'), orderBy('createdAt', 'asc'), limit(100))
    );
    return snap.docs.map((d) => ({ ...(d.data() as TicketMessageDoc), messageId: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `supportTickets/${ticketId}/messages`);
  }
}

export async function sendTicketMessage(input: {
  ticketId: string;
  senderId: string;
  senderName: string;
  senderRole: 'customer' | 'admin';
  body: string;
  newStatus?: TicketStatus;
  ticketOwnerUid?: string;
}): Promise<void> {
  const messageId = generateId('MSG');
  try {
    await setDoc(doc(db, 'supportTickets', input.ticketId, 'messages', messageId), {
      messageId,
      senderId: input.senderId,
      senderName: sanitizeText(input.senderName, 100),
      senderRole: input.senderRole,
      body: sanitizeText(input.body, 2000),
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'supportTickets', input.ticketId), {
      ...(input.newStatus ? { status: input.newStatus } : {}),
      updatedAt: serverTimestamp(),
    });
    if (input.senderRole === 'admin' && input.ticketOwnerUid) {
      await createNotification({
        userId: input.ticketOwnerUid,
        title: `Reply on ticket ${input.ticketId}`,
        message: 'Support has replied to your ticket. Open Support to read the message.',
        type: 'support',
        link: '/dashboard/support',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `supportTickets/${input.ticketId}/messages/${messageId}`);
  }
}

// ---------- Admin CRUD & Analytics ----------
export async function fetchAdminDashboardData(): Promise<{
  users: UserProfile[];
  orders: OrderDoc[];
  payments: PaymentDoc[];
  transactions: TransactionDoc[];
  tickets: SupportTicketDoc[];
  coupons: CouponDoc[];
  logs: AdminLogDoc[];
}> {
  try {
    const [uSnap, oSnap, pSnap, txSnap, tSnap, cSnap, lSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(150))),
      getDocs(query(collection(db, 'orders'), limit(150))),
      getDocs(query(collection(db, 'payments'), limit(150))),
      getDocs(query(collection(db, 'transactions'), limit(150))),
      getDocs(query(collection(db, 'supportTickets'), limit(100))),
      getDocs(query(collection(db, 'coupons'), limit(100))),
      getDocs(query(collection(db, 'adminLogs'), limit(100))),
    ]);

    return {
      users: uSnap.docs.map((d) => d.data() as UserProfile),
      orders: oSnap.docs
        .map((d) => ({ ...(d.data() as OrderDoc), orderId: d.id }))
        .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt)),
      payments: pSnap.docs
        .map((d) => ({ ...(d.data() as PaymentDoc), paymentId: d.id }))
        .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt)),
      transactions: txSnap.docs
        .map((d) => ({ ...(d.data() as TransactionDoc), transactionId: d.id }))
        .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt)),
      tickets: tSnap.docs
        .map((d) => ({ ...(d.data() as SupportTicketDoc), ticketId: d.id }))
        .sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt)),
      coupons: cSnap.docs.map((d) => d.data() as CouponDoc),
      logs: lSnap.docs
        .map((d) => d.data() as AdminLogDoc)
        .sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt)),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin-dashboard');
  }
}

export async function adminSaveProduct(
  product: Omit<ProductDoc, 'createdAt' | 'updatedAt' | 'createdAtMs'>,
  isNew: boolean,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  const payload = {
    productId: product.productId,
    title: sanitizeText(product.title, 120),
    description: sanitizeText(product.description, 3000),
    categoryId: product.categoryId,
    imageURL: sanitizeText(product.imageURL, 500),
    galleryImages: (product.galleryImages ?? []).slice(0, 6),
    price: Math.max(0, Number(product.price)),
    ...(product.salePrice && product.salePrice > 0 ? { salePrice: Number(product.salePrice) } : {}),
    stockStatus: product.stockStatus,
    isFeatured: Boolean(product.isFeatured),
    isPopular: Boolean(product.isPopular),
    isActive: Boolean(product.isActive),
    tags: (product.tags ?? []).slice(0, 10),
    deliveryNote: sanitizeText(product.deliveryNote ?? '', 400),
    fileFormat: sanitizeText(product.fileFormat ?? '', 120),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'products', product.productId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'products', product.productId), payload);
    }
    await recordAdminLog(actorUid, actorEmail, isNew ? 'CREATE_PRODUCT' : 'UPDATE_PRODUCT', product.productId, product.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${product.productId}`);
  }
}

export async function adminDeleteProduct(productId: string, actorUid: string, actorEmail: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
    await recordAdminLog(actorUid, actorEmail, 'DELETE_PRODUCT', productId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function adminSaveCategory(
  category: Omit<CategoryDoc, 'createdAt'>,
  isNew: boolean,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', category.categoryId), {
        ...category,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'categories', category.categoryId), {
        name: sanitizeText(category.name, 80),
        slug: sanitizeText(category.slug, 80),
        description: sanitizeText(category.description, 400),
        imageURL: sanitizeText(category.imageURL, 500),
        sortOrder: Number(category.sortOrder ?? 1),
        isActive: Boolean(category.isActive),
      });
    }
    await recordAdminLog(actorUid, actorEmail, isNew ? 'CREATE_CATEGORY' : 'UPDATE_CATEGORY', category.categoryId, category.name);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${category.categoryId}`);
  }
}

export async function adminDeleteCategory(categoryId: string, actorUid: string, actorEmail: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
    await recordAdminLog(actorUid, actorEmail, 'DELETE_CATEGORY', categoryId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function adminUpdateOrderStatus(input: {
  order: OrderDoc;
  orderStatus: OrderStatus;
  internalNote?: string;
  actorUid: string;
  actorEmail: string;
}): Promise<void> {
  const nextHistory: OrderStatusEvent[] = [
    ...(input.order.statusHistory ?? []).slice(-28),
    { status: input.orderStatus, note: sanitizeText(input.internalNote || `Status updated to ${input.orderStatus}.`, 200), at: new Date().toISOString() },
  ];
  try {
    await updateDoc(doc(db, 'orders', input.order.orderId), {
      orderStatus: input.orderStatus,
      ...(input.internalNote !== undefined ? { internalNote: sanitizeText(input.internalNote, 1000) } : {}),
      statusHistory: nextHistory,
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: input.order.userId,
      title: `Order ${input.order.orderId} updated`,
      message: `Your order status is now ${input.orderStatus}.`,
      type: 'order',
      link: `/dashboard/orders/${input.order.orderId}`,
    });
    await recordAdminLog(input.actorUid, input.actorEmail, 'UPDATE_ORDER', input.order.orderId, input.orderStatus);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${input.order.orderId}`);
  }
}

export async function adminReviewPayment(input: {
  payment: PaymentDoc;
  order?: OrderDoc;
  decision: 'Approved' | 'Rejected';
  adminNote: string;
  actorUid: string;
  actorEmail: string;
}): Promise<void> {
  try {
    await updateDoc(doc(db, 'payments', input.payment.paymentId), {
      verificationStatus: input.decision,
      adminNote: sanitizeText(input.adminNote, 600),
      verifiedAt: serverTimestamp(),
    });

    if (input.order) {
      const nextStatus: OrderStatus = input.decision === 'Approved' ? 'Processing' : 'Awaiting Payment';
      const nextPayStatus = input.decision === 'Approved' ? 'Verified' : 'Rejected';
      const nextHistory: OrderStatusEvent[] = [
        ...(input.order.statusHistory ?? []).slice(-28),
        {
          status: nextStatus,
          note: `Payment ${input.decision.toLowerCase()} by admin.${input.adminNote ? ` ${sanitizeText(input.adminNote, 200)}` : ''}`,
          at: new Date().toISOString(),
        },
      ];
      await updateDoc(doc(db, 'orders', input.order.orderId), {
        paymentStatus: nextPayStatus,
        orderStatus: nextStatus,
        statusHistory: nextHistory,
        updatedAt: serverTimestamp(),
      });
    }

    if (input.decision === 'Approved') {
      const txId = generateId('TXN');
      await setDoc(doc(db, 'transactions', txId), {
        transactionId: txId,
        userId: input.payment.userId,
        orderId: input.payment.orderId,
        type: 'payment_verified',
        amount: input.payment.amount,
        method: input.payment.method,
        description: `Verified ${input.payment.method} payment (${input.payment.transactionReference})`,
        createdAt: serverTimestamp(),
      });
    }

    await createNotification({
      userId: input.payment.userId,
      title: `Payment ${input.decision.toLowerCase()} for ${input.payment.orderId}`,
      message: input.adminNote || `Your ${input.payment.method} transfer has been ${input.decision.toLowerCase()}.`,
      type: 'payment',
      link: `/dashboard/orders/${input.payment.orderId}`,
    });

    await recordAdminLog(input.actorUid, input.actorEmail, `PAYMENT_${input.decision.toUpperCase()}`, input.payment.paymentId, input.adminNote);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payments/${input.payment.paymentId}`);
  }
}

export async function adminSaveBanner(
  banner: Omit<BannerDoc, 'createdAt'>,
  isNew: boolean,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  try {
    if (isNew) {
      await setDoc(doc(db, 'banners', banner.bannerId), {
        ...banner,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'banners', banner.bannerId), {
        headline: sanitizeText(banner.headline, 140),
        subtitle: sanitizeText(banner.subtitle ?? '', 300),
        ctaText: sanitizeText(banner.ctaText ?? '', 40),
        ctaLink: sanitizeText(banner.ctaLink ?? '', 200),
        imageURL: sanitizeText(banner.imageURL, 500),
        isActive: Boolean(banner.isActive),
        sortOrder: Number(banner.sortOrder ?? 1),
      });
    }
    await recordAdminLog(actorUid, actorEmail, isNew ? 'CREATE_BANNER' : 'UPDATE_BANNER', banner.bannerId);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `banners/${banner.bannerId}`);
  }
}

export async function adminDeleteBanner(bannerId: string, actorUid: string, actorEmail: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
    await recordAdminLog(actorUid, actorEmail, 'DELETE_BANNER', bannerId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `banners/${bannerId}`);
  }
}

export async function adminSaveSettings(settings: StoreSettingsDoc, actorUid: string, actorEmail: string): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'public'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
    await recordAdminLog(actorUid, actorEmail, 'UPDATE_SETTINGS', 'settings/public');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/public');
  }
}

export async function adminDeleteReview(reviewId: string, actorUid: string, actorEmail: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
    await recordAdminLog(actorUid, actorEmail, 'DELETE_REVIEW', reviewId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

export async function adminToggleUserStatus(user: UserProfile, actorUid: string, actorEmail: string): Promise<void> {
  const nextStatus = user.accountStatus === 'active' ? 'suspended' : 'active';
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      accountStatus: nextStatus,
      updatedAt: serverTimestamp(),
    });
    await recordAdminLog(actorUid, actorEmail, 'TOGGLE_USER_STATUS', user.uid, nextStatus);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
  }
}
