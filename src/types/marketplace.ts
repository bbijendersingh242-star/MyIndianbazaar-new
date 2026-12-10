export type LanguageCode = 'en' | 'hi';

export type ListingCondition =
  | 'Brand New'
  | 'Like New'
  | 'Gently Used'
  | 'Used'
  | 'Refurbished';

export type ListingStatus = 'active' | 'sold' | 'removed';

export type ReportReason =
  | 'Fraud / Scam'
  | 'Prohibited Item'
  | 'Fake Product'
  | 'Spam / Duplicate'
  | 'Abusive Seller'
  | 'Wrong Price / Info';

export type ReportStatus = 'open' | 'reviewed' | 'dismissed' | 'action_taken';

export type NotificationType = 'message' | 'listing' | 'system' | 'safety';

export const VALIDATION_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  MAX_ID_LEN: 128,
  NAME_MIN: 2,
  NAME_MAX: 80,
  CITY_MIN: 2,
  CITY_MAX: 80,
  LOCALITY_MIN: 2,
  LOCALITY_MAX: 100,
  BIO_MAX: 300,
  TITLE_MIN: 3,
  TITLE_MAX: 120,
  DESC_MIN: 10,
  DESC_MAX: 2500,
  MAX_PRICE: 1000000000,
  MAX_IMAGES: 5,
  MAX_IMAGE_DATA_LEN: 200000,
  MAX_MSG_LEN: 1500,
  MAX_REPORT_DETAILS: 1000,
} as const;

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  city: string;
  bio?: string;
  rating?: number;
  reviewCount?: number;
  isBlocked: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email?: string;
  phone?: string;
  notificationsEnabled: boolean;
  language: LanguageCode;
  updatedAt: unknown;
}

export interface CategoryItem {
  id: string;
  name: string;
  nameHi: string;
  icon: string;
  order: number;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface Listing {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerPhoto?: string;
  title: string;
  description: string;
  price: number;
  negotiable: boolean;
  category: string;
  condition: ListingCondition;
  city: string;
  locality: string;
  images: string[];
  status: ListingStatus;
  featured: boolean;
  viewsCount?: number;
  createdAt: unknown;
  updatedAt: unknown;
  isShowcase?: boolean;
}

export interface FavoriteItem {
  userId: string;
  listingId: string;
  title: string;
  price: number;
  image?: string;
  city: string;
  createdAt: unknown;
}

export interface ChatThread {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPrice: number;
  listingImage?: string;
  buyerId: string;
  buyerName: string;
  buyerPhoto?: string;
  sellerId: string;
  sellerName: string;
  sellerPhoto?: string;
  participantIds: string[];
  lastMessage: string;
  lastSenderId?: string;
  unreadByBuyer: number;
  unreadBySeller: number;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: NotificationType;
  targetId?: string;
  read: boolean;
  createdAt: unknown;
}

export interface ReportItem {
  id: string;
  listingId: string;
  listingTitle: string;
  reportedUserId: string;
  reporterId: string;
  reporterName: string;
  reason: ReportReason;
  details?: string;
  status: ReportStatus;
  adminNotes?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export type AppRoute =
  | { name: 'home' }
  | { name: 'login' }
  | { name: 'signup' }
  | { name: 'forgot-password' }
  | { name: 'categories' }
  | { name: 'search'; query?: string; category?: string }
  | { name: 'product'; listingId: string }
  | { name: 'post' }
  | { name: 'edit'; listingId: string }
  | { name: 'my-listings' }
  | { name: 'favorites' }
  | { name: 'profile'; userId?: string }
  | { name: 'edit-profile' }
  | { name: 'chats' }
  | { name: 'chat'; chatId: string }
  | { name: 'notifications' }
  | { name: 'settings' }
  | { name: 'report'; listingId: string }
  | { name: 'admin' };
