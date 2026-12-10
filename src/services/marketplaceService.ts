import {
  Unsubscribe,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../lib/firebase';
import {DEFAULT_CATEGORIES, STARTER_SHOWCASE_LISTINGS} from '../constants/marketplace';
import type {
  AppNotification,
  CategoryItem,
  ChatMessage,
  ChatThread,
  FavoriteItem,
  Listing,
  ListingCondition,
  ListingStatus,
  ReportItem,
  ReportReason,
  ReportStatus,
  UserPublicProfile,
} from '../types/marketplace';
import {VALIDATION_LIMITS} from '../types/marketplace';

function buildId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function buildDeterministicChatId(listingId: string, buyerId: string): string {
  return `${listingId}__${buyerId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

// ==================== LISTINGS ====================
export async function fetchActiveListings(maxItems = 60): Promise<Listing[]> {
  try {
    const q = query(
      collection(db, 'listings'),
      where('status', '==', 'active'),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({id: d.id, ...d.data()}) as Listing);
    items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'listings');
  }
}

export async function fetchListingById(listingId: string): Promise<Listing | null> {
  const showcase = STARTER_SHOWCASE_LISTINGS.find((item) => item.id === listingId);
  if (showcase) {
    try {
      const snap = await getDoc(doc(db, 'listings', listingId));
      if (snap.exists()) {
        return {id: snap.id, ...snap.data()} as Listing;
      }
    } catch {
      // Fallback to showcase if unseeded
    }
    return showcase;
  }

  try {
    const snap = await getDoc(doc(db, 'listings', listingId));
    if (!snap.exists()) return null;
    return {id: snap.id, ...snap.data()} as Listing;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `listings/${listingId}`);
  }
}

export async function fetchSellerListings(sellerId: string): Promise<Listing[]> {
  try {
    const q = query(
      collection(db, 'listings'),
      where('sellerId', '==', sellerId),
      limit(50),
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({id: d.id, ...d.data()}) as Listing);
    items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    return items;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `listings?sellerId=${sellerId}`);
  }
}

export async function createListing(input: {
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
}): Promise<string> {
  const listingId = buildId('ad');
  const title = input.title.trim().slice(0, VALIDATION_LIMITS.TITLE_MAX);
  const description = input.description.trim().slice(0, VALIDATION_LIMITS.DESC_MAX);
  const city = input.city.trim().slice(0, VALIDATION_LIMITS.CITY_MAX);
  const locality = input.locality.trim().slice(0, VALIDATION_LIMITS.LOCALITY_MAX);
  const images = input.images.slice(0, VALIDATION_LIMITS.MAX_IMAGES);

  if (title.length < VALIDATION_LIMITS.TITLE_MIN) {
    throw new Error('Title must be at least 3 characters.');
  }
  if (description.length < VALIDATION_LIMITS.DESC_MIN) {
    throw new Error('Description must be at least 10 characters.');
  }
  if (images.length === 0) {
    throw new Error('Please add at least 1 product photo.');
  }
  if (input.price < 0 || Number.isNaN(input.price)) {
    throw new Error('Please enter a valid price in INR.');
  }

  const payload: Record<string, unknown> = {
    sellerId: input.sellerId,
    sellerName: input.sellerName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX) || 'Seller',
    title,
    description,
    price: Math.round(input.price),
    negotiable: Boolean(input.negotiable),
    category: input.category.trim().slice(0, 60),
    condition: input.condition,
    city,
    locality,
    images,
    status: 'active',
    featured: false,
    viewsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.sellerPhoto && input.sellerPhoto.length <= VALIDATION_LIMITS.MAX_IMAGE_DATA_LEN) {
    payload.sellerPhoto = input.sellerPhoto;
  }

  try {
    await setDoc(doc(db, 'listings', listingId), payload);
    return listingId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `listings/${listingId}`);
  }
}

export async function updateListing(
  listingId: string,
  updates: {
    title: string;
    description: string;
    price: number;
    negotiable: boolean;
    category: string;
    condition: ListingCondition;
    city: string;
    locality: string;
    images: string[];
    status: 'active' | 'sold';
  },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'listings', listingId), {
      title: updates.title.trim().slice(0, VALIDATION_LIMITS.TITLE_MAX),
      description: updates.description.trim().slice(0, VALIDATION_LIMITS.DESC_MAX),
      price: Math.max(0, Math.round(updates.price)),
      negotiable: Boolean(updates.negotiable),
      category: updates.category.trim().slice(0, 60),
      condition: updates.condition,
      city: updates.city.trim().slice(0, VALIDATION_LIMITS.CITY_MAX),
      locality: updates.locality.trim().slice(0, VALIDATION_LIMITS.LOCALITY_MAX),
      images: updates.images.slice(0, VALIDATION_LIMITS.MAX_IMAGES),
      status: updates.status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `listings/${listingId}`);
  }
}

export async function deleteListing(listingId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'listings', listingId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `listings/${listingId}`);
  }
}

// ==================== FAVORITES ====================
export function subscribeFavorites(
  userId: string,
  onData: (items: FavoriteItem[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'users', userId, 'favorites'),
    where('userId', '==', userId),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as FavoriteItem);
      items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, `users/${userId}/favorites`);
    },
  );
}

export async function toggleFavorite(userId: string, listing: Listing, currentlySaved: boolean): Promise<boolean> {
  const favRef = doc(db, 'users', userId, 'favorites', listing.id);
  try {
    if (currentlySaved) {
      await deleteDoc(favRef);
      return false;
    }
    const payload: Record<string, unknown> = {
      userId,
      listingId: listing.id,
      title: listing.title.slice(0, VALIDATION_LIMITS.TITLE_MAX),
      price: listing.price,
      city: listing.city.slice(0, VALIDATION_LIMITS.CITY_MAX),
      createdAt: serverTimestamp(),
    };
    if (listing.images[0] && listing.images[0].length <= VALIDATION_LIMITS.MAX_IMAGE_DATA_LEN) {
      payload.image = listing.images[0];
    }
    await setDoc(favRef, payload);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}/favorites/${listing.id}`);
  }
}

// ==================== PROFILES ====================
export async function fetchPublicUser(userId: string): Promise<UserPublicProfile | null> {
  if (userId.startsWith('showcase_seller_')) {
    const match = STARTER_SHOWCASE_LISTINGS.find((s) => s.sellerId === userId);
    if (!match) return null;
    return {
      uid: match.sellerId,
      displayName: match.sellerName,
      city: match.city,
      bio: 'Verified local seller on Indian Bazaar.',
      rating: 4.9,
      reviewCount: 12,
      isBlocked: false,
      createdAt: match.createdAt,
      updatedAt: match.updatedAt,
    };
  }

  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (!snap.exists()) return null;
    return snap.data() as UserPublicProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${userId}`);
  }
}

export async function updateUserProfileData(
  userId: string,
  data: {
    displayName: string;
    city: string;
    bio: string;
    photoURL?: string;
    phone?: string;
    notificationsEnabled?: boolean;
  },
): Promise<void> {
  try {
    const publicUpdate: Record<string, unknown> = {
      displayName: data.displayName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX),
      city: data.city.trim().slice(0, VALIDATION_LIMITS.CITY_MAX),
      bio: data.bio.trim().slice(0, VALIDATION_LIMITS.BIO_MAX),
      updatedAt: serverTimestamp(),
    };
    if (data.photoURL !== undefined) {
      publicUpdate.photoURL = data.photoURL.slice(0, VALIDATION_LIMITS.MAX_IMAGE_DATA_LEN);
    }
    await updateDoc(doc(db, 'users', userId), publicUpdate);

    const privateUpdate: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (data.phone !== undefined) {
      privateUpdate.phone = data.phone.trim().slice(0, 24);
    }
    if (data.notificationsEnabled !== undefined) {
      privateUpdate.notificationsEnabled = Boolean(data.notificationsEnabled);
    }
    if (Object.keys(privateUpdate).length > 1) {
      await updateDoc(doc(db, 'users', userId, 'private', 'info'), privateUpdate);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
  }
}

// ==================== REAL-TIME CHATS ====================
export async function getOrCreateChatThread(params: {
  listing: Listing;
  buyerId: string;
  buyerName: string;
  buyerPhoto?: string;
}): Promise<string> {
  const {listing, buyerId, buyerName, buyerPhoto} = params;
  if (listing.sellerId === buyerId) {
    throw new Error('You cannot start a chat on your own listing.');
  }
  if (listing.isShowcase) {
    throw new Error('This is a showcase preview listing. Sign in or post a real ad to start live buyer-seller chats.');
  }

  const chatId = buildDeterministicChatId(listing.id, buyerId);
  const chatRef = doc(db, 'chats', chatId);

  try {
    const existingSnap = await getDoc(chatRef);
    if (existingSnap.exists()) {
      return chatId;
    }

    const payload: Record<string, unknown> = {
      listingId: listing.id,
      listingTitle: listing.title.slice(0, VALIDATION_LIMITS.TITLE_MAX),
      listingPrice: listing.price,
      buyerId,
      buyerName: buyerName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX) || 'Buyer',
      sellerId: listing.sellerId,
      sellerName: listing.sellerName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX) || 'Seller',
      participantIds: [buyerId, listing.sellerId],
      lastMessage: '',
      unreadByBuyer: 0,
      unreadBySeller: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (listing.images[0] && listing.images[0].length <= VALIDATION_LIMITS.MAX_IMAGE_DATA_LEN) {
      payload.listingImage = listing.images[0];
    }
    if (buyerPhoto && buyerPhoto.length <= VALIDATION_LIMITS.MAX_IMAGE_DATA_LEN) {
      payload.buyerPhoto = buyerPhoto;
    }
    if (listing.sellerPhoto && listing.sellerPhoto.length <= VALIDATION_LIMITS.MAX_IMAGE_DATA_LEN) {
      payload.sellerPhoto = listing.sellerPhoto;
    }

    await setDoc(chatRef, payload);
    return chatId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `chats/${chatId}`);
  }
}

export function subscribeUserChats(
  userId: string,
  onData: (threads: ChatThread[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'chats'),
    where('participantIds', 'array-contains', userId),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const threads = snap.docs.map((d) => ({id: d.id, ...d.data()}) as ChatThread);
      threads.sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
      onData(threads);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'chats');
    },
  );
}

export function subscribeChatMessages(
  chatId: string,
  onData: (messages: ChatMessage[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(200),
  );
  return onSnapshot(
    q,
    (snap) => {
      const msgs = snap.docs.map((d) => ({id: d.id, ...d.data()}) as ChatMessage);
      onData(msgs);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, `chats/${chatId}/messages`);
    },
  );
}

export async function sendChatMessage(params: {
  chat: ChatThread;
  senderId: string;
  senderName: string;
  text: string;
}): Promise<void> {
  const {chat, senderId, senderName, text} = params;
  const cleanText = text.trim().slice(0, VALIDATION_LIMITS.MAX_MSG_LEN);
  if (!cleanText) return;

  const messageId = buildId('msg');
  const isBuyerSender = senderId === chat.buyerId;
  const recipientId = isBuyerSender ? chat.sellerId : chat.buyerId;

  const batch = writeBatch(db);
  const msgRef = doc(db, 'chats', chat.id, 'messages', messageId);
  batch.set(msgRef, {
    chatId: chat.id,
    senderId,
    text: cleanText,
    createdAt: serverTimestamp(),
  });

  const chatRef = doc(db, 'chats', chat.id);
  batch.update(chatRef, {
    lastMessage: cleanText.slice(0, 500),
    lastSenderId: senderId,
    unreadByBuyer: isBuyerSender ? 0 : Math.min(9999, (chat.unreadByBuyer || 0) + 1),
    unreadBySeller: isBuyerSender ? Math.min(9999, (chat.unreadBySeller || 0) + 1) : 0,
    updatedAt: serverTimestamp(),
  });

  const notifId = buildId('notif');
  batch.set(doc(db, 'notifications', notifId), {
    userId: recipientId,
    title: `New message from ${senderName.slice(0, 40)}`,
    body: `${chat.listingTitle.slice(0, 50)}: ${cleanText.slice(0, 140)}`,
    type: 'message',
    targetId: chat.id,
    read: false,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `chats/${chat.id}/messages/${messageId}`);
  }
}

export async function markChatAsRead(chat: ChatThread, currentUserId: string): Promise<void> {
  const isBuyer = currentUserId === chat.buyerId;
  const currentUnread = isBuyer ? chat.unreadByBuyer : chat.unreadBySeller;
  if (!currentUnread) return;

  try {
    await updateDoc(doc(db, 'chats', chat.id), {
      ...(isBuyer ? {unreadByBuyer: 0} : {unreadBySeller: 0}),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Silent non-blocking mark-read
  }
}

// ==================== NOTIFICATIONS ====================
export function subscribeNotifications(
  userId: string,
  onData: (items: AppNotification[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({id: d.id, ...d.data()}) as AppNotification);
      items.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'notifications');
    },
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {read: true});
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function deleteNotification(notificationId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notifications', notificationId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `notifications/${notificationId}`);
  }
}

// ==================== REPORTS ====================
export async function submitReport(params: {
  listing: Listing;
  reporterId: string;
  reporterName: string;
  reason: ReportReason;
  details: string;
}): Promise<string> {
  if (params.listing.isShowcase) {
    throw new Error('Sample showcase previews cannot be reported. Reports apply to live marketplace listings.');
  }
  const reportId = buildId('rep');
  try {
    await setDoc(doc(db, 'reports', reportId), {
      listingId: params.listing.id,
      listingTitle: params.listing.title.slice(0, VALIDATION_LIMITS.TITLE_MAX),
      reportedUserId: params.listing.sellerId,
      reporterId: params.reporterId,
      reporterName: params.reporterName.trim().slice(0, VALIDATION_LIMITS.NAME_MAX) || 'User',
      reason: params.reason,
      details: params.details.trim().slice(0, VALIDATION_LIMITS.MAX_REPORT_DETAILS),
      status: 'open',
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reportId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
  }
}

// ==================== CATEGORIES ====================
export async function fetchCategories(): Promise<CategoryItem[]> {
  try {
    const q = query(
      collection(db, 'categories'),
      where('isActive', '==', true),
      limit(30),
    );
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_CATEGORIES;
    const items = snap.docs.map((d) => ({id: d.id, ...d.data()}) as CategoryItem);
    items.sort((a, b) => a.order - b.order);
    return items;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

// ==================== ADMIN ACTIONS ====================
export async function adminFetchDashboardData(): Promise<{
  listings: Listing[];
  users: UserPublicProfile[];
  reports: ReportItem[];
  categories: CategoryItem[];
}> {
  try {
    const [listingsSnap, usersSnap, reportsSnap, categoriesSnap] = await Promise.all([
      getDocs(query(collection(db, 'listings'), limit(100))),
      getDocs(query(collection(db, 'users'), limit(100))),
      getDocs(query(collection(db, 'reports'), limit(100))),
      getDocs(query(collection(db, 'categories'), limit(50))),
    ]);

    const listings = listingsSnap.docs.map((d) => ({id: d.id, ...d.data()}) as Listing);
    listings.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

    const users = usersSnap.docs.map((d) => d.data() as UserPublicProfile);
    users.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

    const reports = reportsSnap.docs.map((d) => ({id: d.id, ...d.data()}) as ReportItem);
    reports.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

    const categories = categoriesSnap.empty
      ? DEFAULT_CATEGORIES
      : categoriesSnap.docs.map((d) => ({id: d.id, ...d.data()}) as CategoryItem).sort((a, b) => a.order - b.order);

    return {listings, users, reports, categories};
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin-dashboard');
  }
}

export async function adminUpdateListingStatus(
  listingId: string,
  status: ListingStatus,
  featured?: boolean,
): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (featured !== undefined) {
      payload.featured = featured;
    }
    await updateDoc(doc(db, 'listings', listingId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `listings/${listingId}`);
  }
}

export async function adminToggleUserBlock(userId: string, isBlocked: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', userId), {
      isBlocked,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function adminResolveReport(
  reportId: string,
  status: ReportStatus,
  adminNotes: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      adminNotes: adminNotes.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function adminUpsertCategory(category: CategoryItem): Promise<void> {
  try {
    await setDoc(doc(db, 'categories', category.id), {
      id: category.id,
      name: category.name.trim().slice(0, 60),
      nameHi: category.nameHi.trim().slice(0, 80),
      icon: category.icon.trim().slice(0, 40),
      order: category.order,
      isActive: category.isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `categories/${category.id}`);
  }
}

export async function adminSeedMarketplace(adminUid: string, adminName: string): Promise<void> {
  const batch = writeBatch(db);
  for (const cat of DEFAULT_CATEGORIES.slice(0, 14)) {
    batch.set(doc(db, 'categories', cat.id), {
      ...cat,
      updatedAt: serverTimestamp(),
    });
  }
  // Seed up to 5 real starter listings owned by admin so buyers can test real chats & favorites immediately
  for (const item of STARTER_SHOWCASE_LISTINGS.slice(0, 5)) {
    const id = `seed_${item.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    batch.set(doc(db, 'listings', id), {
      sellerId: adminUid,
      sellerName: adminName || 'Indian Bazaar Official',
      title: item.title,
      description: item.description,
      price: item.price,
      negotiable: item.negotiable,
      category: item.category,
      condition: item.condition,
      city: item.city,
      locality: item.locality,
      images: item.images,
      status: 'active',
      featured: item.featured,
      viewsCount: item.viewsCount || 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'admin-seed');
  }
}

function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && 'toMillis' in ts && typeof (ts as {toMillis: () => number}).toMillis === 'function') {
    return (ts as {toMillis: () => number}).toMillis();
  }
  if (typeof ts === 'string' || typeof ts === 'number') {
    const d = new Date(ts).getTime();
    return Number.isNaN(d) ? 0 : d;
  }
  return 0;
}
