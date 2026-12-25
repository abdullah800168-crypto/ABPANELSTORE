import type { OrderStatus, PaymentMethodName, PaymentStatus } from '../utils/commerce';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  photoURL?: string;
  phone?: string;
  role: 'customer' | 'admin';
  walletBalance: number;
  accountStatus: 'active' | 'suspended';
  emailVerified?: boolean;
  notifyOrders?: boolean;
  notifyOffers?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryDoc {
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  imageURL: string;
  sortOrder?: number;
  isActive: boolean;
  createdAt?: unknown;
}

export interface ProductDoc {
  productId: string;
  title: string;
  description: string;
  categoryId: string;
  imageURL: string;
  galleryImages?: string[];
  price: number;
  salePrice?: number;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock';
  isFeatured: boolean;
  isPopular?: boolean;
  isActive: boolean;
  tags?: string[];
  deliveryNote?: string;
  fileFormat?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtMs?: number;
}

export interface OrderItem {
  productId: string;
  title: string;
  imageURL: string;
  unitPrice: number;
  quantity: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  note: string;
  at: string;
}

export interface OrderDoc {
  orderId: string;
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
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  statusHistory?: OrderStatusEvent[];
  internalNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentDoc {
  paymentId: string;
  orderId: string;
  userId: string;
  customerName?: string;
  method: PaymentMethodName;
  transactionReference: string;
  proofURL?: string;
  amount: number;
  verificationStatus: 'Under Review' | 'Approved' | 'Rejected';
  adminNote?: string;
  createdAt?: unknown;
  verifiedAt?: unknown;
}

export interface TransactionDoc {
  transactionId: string;
  userId: string;
  orderId?: string;
  type: 'payment_verified' | 'wallet_credit' | 'wallet_debit' | 'refund';
  amount: number;
  method?: string;
  description: string;
  createdAt?: unknown;
}

export interface CouponDoc {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minSpend?: number;
  expiryDate?: string;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
  createdAt?: unknown;
}

export interface ReviewDoc {
  reviewId: string;
  productId: string;
  productTitle?: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  isApproved: boolean;
  createdAt?: unknown;
}

export interface NotificationDoc {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: 'order' | 'payment' | 'support' | 'account' | 'system';
  link?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export type TicketStatus = 'Open' | 'In Progress' | 'Waiting for Customer' | 'Resolved' | 'Closed';
export type TicketCategory =
  | 'Order Issue'
  | 'Payment Verification'
  | 'Product Question'
  | 'Account Help'
  | 'Refund Request'
  | 'General';

export interface SupportTicketDoc {
  ticketId: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  category: TicketCategory;
  subject: string;
  description: string;
  status: TicketStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TicketMessageDoc {
  messageId: string;
  senderId: string;
  senderName: string;
  senderRole: 'customer' | 'admin';
  body: string;
  createdAt?: unknown;
}

export interface BannerDoc {
  bannerId: string;
  headline: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  imageURL: string;
  isActive: boolean;
  sortOrder?: number;
  createdAt?: unknown;
}

export interface PaymentMethodConfig {
  id: string;
  name: PaymentMethodName;
  accountTitle: string;
  accountNumber: string;
  bankName?: string;
  instructions: string;
  enabled: boolean;
}

export interface StoreSettingsDoc {
  siteName: string;
  tagline?: string;
  announcementText: string;
  announcementEnabled?: boolean;
  contactEmail: string;
  whatsappNumber?: string;
  supportHours?: string;
  logoURL?: string;
  socialLinks?: {
    instagram?: string;
    discord?: string;
    youtube?: string;
    twitter?: string;
  };
  paymentMethods?: PaymentMethodConfig[];
  updatedAt?: unknown;
}

export interface AdminLogDoc {
  logId: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  target: string;
  details?: string;
  createdAt?: unknown;
}
