import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { LIMITS, sanitizeString } from './validation';

export type PostCategory = 'community' | 'innovation' | 'commerce' | 'mobility';
export type VideoCategory = 'creators' | 'tech' | 'culture' | 'business';
export type ListingCategory = 'fashion' | 'food' | 'electronics' | 'services';
export type ServiceType = 'mobile_money' | 'utility_bill' | 'transit_pass' | 'airtime';

function requireVerifiedUser() {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('AUTH_VERIFIED_REQUIRED');
  }
  return user;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  category: PostCategory;
  title: string;
  body: string;
  city: string;
  likesCount: number;
  createdAt?: Timestamp | null;
}

export interface VideoItem {
  id: string;
  creatorId: string;
  creatorName: string;
  title: string;
  category: VideoCategory;
  city: string;
  durationSec: number;
  thumbnailUrl: string;
  videoUrl?: string;
  viewsCount: number;
  createdAt?: Timestamp | null;
}

export interface MarketListing {
  id: string;
  sellerId: string;
  sellerName: string;
  title: string;
  description: string;
  priceTzs: number;
  category: ListingCategory;
  city: string;
  imageUrl: string;
  status: 'available' | 'reserved' | 'sold';
  reservedBy?: string;
  createdAt?: Timestamp | null;
}

export interface Community {
  id: string;
  creatorId: string;
  name: string;
  topic: string;
  city: string;
  memberCount: number;
  createdAt?: Timestamp | null;
}

export interface CommunityMessage {
  id: string;
  communityId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt?: Timestamp | null;
}

export interface ServiceRequestItem {
  id: string;
  user.uid: string;
  serviceType: ServiceType;
  recipient: string;
  amountTzs: number;
  reference: string;
  status: 'pending' | 'completed';
  createdAt?: Timestamp | null;
}

export function subscribeToPosts(
  onData: (posts: FeedPost[]) => void,
  onError: (err: Error) => void,
) {
  const q = query(
    collection(db, 'posts'),
    where('visibility', '==', 'public'),
    limit(30),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FeedPost, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'posts');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export async function createPost(params: {
  authorId: string;
  authorName: string;
  category: PostCategory;
  title: string;
  body: string;
  city: string;
}) {
  const user = requireVerifiedUser();
  const title = sanitizeString(params.title, LIMITS.POST_TITLE_MAX);
  const body = sanitizeString(params.body, LIMITS.POST_BODY_MAX);
  const city = sanitizeString(params.city || 'Dar es Salaam', LIMITS.CITY_MAX);
  const authorName = sanitizeString(params.authorName || 'CRITICAL Member', LIMITS.DISPLAY_NAME_MAX);

  if (title.length < LIMITS.POST_TITLE_MIN || body.length < LIMITS.POST_BODY_MIN || city.length < LIMITS.CITY_MIN) {
    throw new Error('VALIDATION_POST_LENGTH');
  }

  try {
    await addDoc(collection(db, 'posts'), {
      authorId: user.uid,
      authorName,
      category: params.category,
      title,
      body,
      city,
      visibility: 'public',
      likesCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'posts');
  }
}

export async function likePost(postId: string, _currentLikes: number) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) throw new Error('AUTH_VERIFIED_REQUIRED');
  const postRef = doc(db, 'posts', postId);
  const likeRef = doc(db, 'posts', postId, 'likes', user.uid);
  try {
    await runTransaction(db, async (transaction) => {
      const [postSnap, likeSnap] = await Promise.all([
        transaction.get(postRef),
        transaction.get(likeRef),
      ]);
      if (!postSnap.exists()) throw new Error('POST_NOT_FOUND');
      if (likeSnap.exists()) return;
      const likesCount = Number(postSnap.data().likesCount || 0);
      transaction.set(likeRef, { user.uid: user.uid, createdAt: serverTimestamp() });
      transaction.update(postRef, { likesCount: likesCount + 1, updatedAt: serverTimestamp() });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `posts/${postId}/likes`);
  }
}

export function subscribeToVideos(
  onData: (videos: VideoItem[]) => void,
  onError: (err: Error) => void,
) {
  const q = query(
    collection(db, 'videos'),
    where('visibility', '==', 'public'),
    limit(30),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<VideoItem, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'videos');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export async function createVideo(params: {
  creatorId: string;
  creatorName: string;
  title: string;
  category: VideoCategory;
  city: string;
  durationSec: number;
  thumbnailUrl: string;
  videoUrl?: string;
}) {
  const user = requireVerifiedUser();
  const title = sanitizeString(params.title, LIMITS.VIDEO_TITLE_MAX);
  const city = sanitizeString(params.city || 'Arusha', LIMITS.CITY_MAX);
  const creatorName = sanitizeString(params.creatorName || 'CRITICAL Creator', LIMITS.DISPLAY_NAME_MAX);
  const durationSec = Math.min(
    LIMITS.VIDEO_DURATION_MAX,
    Math.max(LIMITS.VIDEO_DURATION_MIN, Math.round(params.durationSec)),
  );

  if (title.length < LIMITS.VIDEO_TITLE_MIN) {
    throw new Error('VALIDATION_VIDEO_TITLE');
  }

  try {
    await addDoc(collection(db, 'videos'), {
      creatorId: user.uid,
      creatorName,
      title,
      category: params.category,
      city,
      durationSec,
      thumbnailUrl: sanitizeString(params.thumbnailUrl, 500),
      ...(params.videoUrl ? { videoUrl: sanitizeString(params.videoUrl, 500) } : {}),
      visibility: 'public',
      viewsCount: 0,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'videos');
  }
}

export async function incrementVideoView(videoId: string, _currentViews: number) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) throw new Error('AUTH_VERIFIED_REQUIRED');
  const videoRef = doc(db, 'videos', videoId);
  const viewRef = doc(db, 'videos', videoId, 'views', user.uid);
  try {
    await runTransaction(db, async (transaction) => {
      const [videoSnap, viewSnap] = await Promise.all([
        transaction.get(videoRef),
        transaction.get(viewRef),
      ]);
      if (!videoSnap.exists()) throw new Error('VIDEO_NOT_FOUND');
      if (viewSnap.exists()) return;
      const viewsCount = Number(videoSnap.data().viewsCount || 0);
      transaction.set(viewRef, { user.uid: user.uid, createdAt: serverTimestamp() });
      transaction.update(videoRef, { viewsCount: viewsCount + 1 });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `videos/${videoId}/views`);
  }
}

export function subscribeToListings(
  onData: (listings: MarketListing[]) => void,
  onError: (err: Error) => void,
) {
  const q = query(
    collection(db, 'listings'),
    where('visibility', '==', 'public'),
    limit(30),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MarketListing, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'listings');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export async function createListing(params: {
  sellerId: string;
  sellerName: string;
  title: string;
  description: string;
  priceTzs: number;
  category: ListingCategory;
  city: string;
  imageUrl: string;
}) {
  const user = requireVerifiedUser();
  const title = sanitizeString(params.title, LIMITS.LISTING_TITLE_MAX);
  const description = sanitizeString(params.description, LIMITS.LISTING_DESC_MAX);
  const city = sanitizeString(params.city || 'Dar es Salaam', LIMITS.CITY_MAX);
  const priceTzs = Math.min(
    LIMITS.LISTING_PRICE_MAX,
    Math.max(LIMITS.LISTING_PRICE_MIN, Math.round(params.priceTzs)),
  );

  if (title.length < LIMITS.LISTING_TITLE_MIN || description.length < LIMITS.LISTING_DESC_MIN) {
    throw new Error('VALIDATION_LISTING_FIELDS');
  }

  try {
    await addDoc(collection(db, 'listings'), {
      sellerId: user.uid,
      sellerName: sanitizeString(params.sellerName || 'CRITICAL Seller', LIMITS.DISPLAY_NAME_MAX),
      title,
      description,
      priceTzs,
      category: params.category,
      city,
      imageUrl: sanitizeString(params.imageUrl, 500),
      status: 'available',
      visibility: 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'listings');
  }
}

export async function updateListingStatus(listingId: string, status: 'reserved' | 'sold') {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) throw new Error('AUTH_VERIFIED_REQUIRED');
  try {
    const listingRef = doc(db, 'listings', listingId);
    if (status === 'reserved') {
      await updateDoc(listingRef, { status, reservedBy: user.uid, updatedAt: serverTimestamp() });
    } else {
      await updateDoc(listingRef, { status, updatedAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `listings/${listingId}`);
  }
}

export function subscribeToCommunities(
  onData: (communities: Community[]) => void,
  onError: (err: Error) => void,
) {
  const q = query(
    collection(db, 'communities'),
    where('visibility', '==', 'public'),
    limit(25),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Community, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'communities');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export async function createCommunity(params: {
  creatorId: string;
  name: string;
  topic: string;
  city: string;
}) {
  const user = requireVerifiedUser();
  const name = sanitizeString(params.name, LIMITS.COMMUNITY_NAME_MAX);
  const topic = sanitizeString(params.topic, LIMITS.COMMUNITY_TOPIC_MAX);
  const city = sanitizeString(params.city || 'Dar es Salaam', LIMITS.CITY_MAX);

  if (name.length < LIMITS.COMMUNITY_NAME_MIN || topic.length < LIMITS.COMMUNITY_TOPIC_MIN) {
    throw new Error('VALIDATION_COMMUNITY_FIELDS');
  }

  try {
    const docRef = await addDoc(collection(db, 'communities'), {
      creatorId: user.uid,
      name,
      topic,
      city,
      visibility: 'public',
      memberCount: 1,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'communities');
  }
}

export function subscribeToMessages(
  communityId: string,
  onData: (messages: CommunityMessage[]) => void,
  onError: (err: Error) => void,
) {
  const q = query(
    collection(db, 'communities', communityId, 'messages'),
    where('visibility', '==', 'public'),
    limit(80),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommunityMessage, 'id'>),
        }))
        .sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `communities/${communityId}/messages`);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export async function sendCommunityMessage(params: {
  communityId: string;
  senderId: string;
  senderName: string;
  text: string;
}) {
  const user = requireVerifiedUser();
  const text = sanitizeString(params.text, LIMITS.MESSAGE_TEXT_MAX);
  if (text.length < LIMITS.MESSAGE_TEXT_MIN) {
    throw new Error('VALIDATION_MESSAGE_EMPTY');
  }

  try {
    await addDoc(collection(db, 'communities', params.communityId, 'messages'), {
      communityId: params.communityId,
      senderId: user.uid,
      senderName: sanitizeString(params.senderName || 'CRITICAL Member', LIMITS.DISPLAY_NAME_MAX),
      text,
      visibility: 'public',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `communities/${params.communityId}/messages`);
  }
}

export function subscribeToServiceRequests(
  user.uid: string,
  onData: (items: ServiceRequestItem[]) => void,
  onError: (err: Error) => void,
) {
  const q = query(
    collection(db, 'serviceRequests'),
    where('user.uid', '==', user.uid),
    limit(20),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ServiceRequestItem, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'serviceRequests');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export async function createServiceRequest(params: {
  user.uid: string;
  serviceType: ServiceType;
  recipient: string;
  amountTzs: number;
  reference: string;
}) {
  const user = requireVerifiedUser();
  const recipient = sanitizeString(params.recipient, LIMITS.SERVICE_RECIPIENT_MAX);
  const reference = sanitizeString(params.reference || 'CRITICAL Pay', LIMITS.SERVICE_REF_MAX);
  const amountTzs = Math.min(
    LIMITS.SERVICE_AMOUNT_MAX,
    Math.max(LIMITS.SERVICE_AMOUNT_MIN, Math.round(params.amountTzs)),
  );

  if (recipient.length < LIMITS.SERVICE_RECIPIENT_MIN || reference.length < LIMITS.SERVICE_REF_MIN) {
    throw new Error('VALIDATION_SERVICE_FIELDS');
  }

  try {
    await addDoc(collection(db, 'serviceRequests'), {
      user.uid: user.uid,
      serviceType: params.serviceType,
      recipient,
      amountTzs,
      reference,
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'serviceRequests');
  }
}

export async function seedStarterEastAfricaData(_user.uid: string, displayName: string) {
  const user = requireVerifiedUser();
  const batch = writeBatch(db);
  const safeName = sanitizeString(displayName || 'CRITICAL Creator', LIMITS.DISPLAY_NAME_MAX);

  const post1 = doc(collection(db, 'posts'));
  batch.set(post1, {
    authorId: user.uid,
    authorName: safeName,
    category: 'innovation',
    title: 'Dar es Salaam Tech & Solar Makers Meetup',
    body: 'Builders, merchants, and hardware creators are meeting this Saturday near Oysterbay to showcase off-grid payment terminals and Swahili voice tools.',
    city: 'Dar es Salaam',
    visibility: 'public',
    likesCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const post2 = doc(collection(db, 'posts'));
  batch.set(post2, {
    authorId: user.uid,
    authorName: safeName,
    category: 'commerce',
    title: 'Direct Kilimanjaro Single-Origin Harvest Arrives',
    body: 'Freshly roasted Moshi highland beans and Zanzibar whole cloves are now available for local pickup across Dar and Arusha.',
    city: 'Moshi',
    visibility: 'public',
    likesCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const video1 = doc(collection(db, 'videos'));
  batch.set(video1, {
    creatorId: user.uid,
    creatorName: safeName,
    title: 'Inside Arusha’s New Creative Co-Work Courtyard',
    category: 'creators',
    city: 'Arusha',
    durationSec: 54,
    thumbnailUrl: '/src/assets/images/video_arusha_creator_1795694355616.jpg',
    visibility: 'public',
    viewsCount: 0,
    createdAt: serverTimestamp(),
  });

  const video2 = doc(collection(db, 'videos'));
  batch.set(video2, {
    creatorId: user.uid,
    creatorName: safeName,
    title: 'Dar Waterfront Golden Hour: Commerce by Dhow & Fiber',
    category: 'business',
    city: 'Dar es Salaam',
    durationSec: 72,
    thumbnailUrl: '/src/assets/images/hero_dar_skyline_1795694354576.jpg',
    visibility: 'public',
    viewsCount: 0,
    createdAt: serverTimestamp(),
  });

  const listing1 = doc(collection(db, 'listings'));
  batch.set(listing1, {
    sellerId: user.uid,
    sellerName: safeName,
    title: 'Handcrafted Maasai Beaded Leather Tote & Kitenge Wrap',
    description: 'Full-grain Tanzanian leather tote paired with woven Kitenge cotton fabric. Made in Arusha.',
    priceTzs: 85000,
    category: 'fashion',
    city: 'Arusha',
    imageUrl: '/src/assets/images/market_kitenge_crafts_1795694354624.jpg',
    status: 'available',
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const listing2 = doc(collection(db, 'listings'));
  batch.set(listing2, {
    sellerId: user.uid,
    sellerName: safeName,
    title: 'Kilimanjaro Roast Coffee & Zanzibar Spice Pack',
    description: '500g medium-roast Arabica beans from Moshi paired with sun-dried Pemba cloves and cinnamon.',
    priceTzs: 32000,
    category: 'food',
    city: 'Zanzibar',
    imageUrl: '/src/assets/images/market_spices_coffee_1795694355848.jpg',
    status: 'available',
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const listing3 = doc(collection(db, 'listings'));
  batch.set(listing3, {
    sellerId: user.uid,
    sellerName: safeName,
    title: 'Solar Compact Power Bank & NFC Merchant Reader',
    description: 'Portable off-grid solar battery pack with contactless tap module for market vendors.',
    priceTzs: 145000,
    category: 'electronics',
    city: 'Dar es Salaam',
    imageUrl: '/src/assets/images/market_solar_hub_1795694355869.jpg',
    status: 'available',
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const community1 = doc(collection(db, 'communities'));
  batch.set(community1, {
    creatorId: user.uid,
    name: 'Dar es Salaam Builders',
    topic: 'Mobile apps, fintech, logistics, and East African startups',
    city: 'Dar es Salaam',
    visibility: 'public',
    memberCount: 1,
    createdAt: serverTimestamp(),
  });

  const community2 = doc(collection(db, 'communities'));
  batch.set(community2, {
    creatorId: user.uid,
    name: 'East Africa Market Traders',
    topic: 'Cross-border shipping, wholesale sourcing, and TZS/KES pricing',
    city: 'Arusha',
    visibility: 'public',
    memberCount: 1,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'starter_seed');
  }
}
