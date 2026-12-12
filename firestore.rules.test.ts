import fs from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  runTransaction,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'critical-rules-test';
let testEnv: RulesTestEnvironment;

function verifiedAuth(uid: string, email: string) {
  return testEnv.authenticatedContext(uid, {
    email,
    email_verified: true,
  });
}

function unverifiedAuth(uid: string, email: string) {
  return testEnv.authenticatedContext(uid, {
    email,
    email_verified: false,
  });
}

beforeAll(async () => {
  const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

describe('CRITICAL Firestore Security Rules', () => {
  it('denies unauthenticated access to private /users and /serviceRequests', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'users', 'alice'), {
        uid: 'alice',
        displayName: 'Alice',
        email: 'alice@example.com',
        language: 'en',
        themeMode: 'light',
        accentTheme: 'orange',
        autoRotateTheme: true,
        onboardingComplete: true,
        city: 'Dar es Salaam',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      await setDoc(doc(db, 'serviceRequests', 'req1'), {
        userId: 'alice',
        serviceType: 'mobile_money',
        recipient: '+255700000001',
        amountTzs: 15000,
        reference: 'Studio',
        status: 'pending',
        createdAt: new Date(),
      });
    });

    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'users', 'alice')));
    await assertFails(getDoc(doc(anonDb, 'serviceRequests', 'req1')));
    await assertFails(
      setDoc(doc(anonDb, 'posts', 'post-anon'), {
        authorId: 'anon',
        authorName: 'Anon',
        category: 'community',
        title: 'Hello',
        body: 'World',
        city: 'Arusha',
        visibility: 'public',
        likesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('allows verified owner to create, read, and update allowed fields in /users/{uid}', async () => {
    const aliceDb = verifiedAuth('alice', 'alice@example.com').firestore();

    await assertSucceeds(
      setDoc(doc(aliceDb, 'users', 'alice'), {
        uid: 'alice',
        displayName: 'Alice',
        email: 'alice@example.com',
        language: 'en',
        themeMode: 'light',
        accentTheme: 'orange',
        autoRotateTheme: true,
        onboardingComplete: false,
        city: 'Dar es Salaam',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    await assertSucceeds(getDoc(doc(aliceDb, 'users', 'alice')));

    await assertSucceeds(
      updateDoc(doc(aliceDb, 'users', 'alice'), {
        language: 'sw',
        themeMode: 'dark',
        city: 'Arusha',
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('blocks unverified users from creating accounts or content', async () => {
    const unverifiedDb = unverifiedAuth('unverified1', 'u@example.com').firestore();

    await assertFails(
      setDoc(doc(unverifiedDb, 'users', 'unverified1'), {
        uid: 'unverified1',
        displayName: 'Unverified',
        email: 'u@example.com',
        language: 'en',
        themeMode: 'light',
        accentTheme: 'orange',
        autoRotateTheme: true,
        onboardingComplete: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    await assertFails(
      setDoc(doc(unverifiedDb, 'posts', 'post-unverified'), {
        authorId: 'unverified1',
        authorName: 'Unverified',
        category: 'community',
        title: 'Blocked post',
        body: 'Should fail',
        city: 'Arusha',
        visibility: 'public',
        likesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('prevents cross-user reads, updates, deletes, and identity spoofing', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'users', 'alice'), {
        uid: 'alice',
        displayName: 'Alice',
        email: 'alice@example.com',
        language: 'en',
        themeMode: 'light',
        accentTheme: 'orange',
        autoRotateTheme: true,
        onboardingComplete: true,
        city: 'Dar es Salaam',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      await setDoc(doc(db, 'profiles', 'alice'), {
        uid: 'alice',
        displayName: 'Alice',
        city: 'Dar es Salaam',
        bio: 'Builder',
        visibility: 'public',
        updatedAt: new Date(),
      });
      await setDoc(doc(db, 'posts', 'p1'), {
        authorId: 'alice',
        authorName: 'Alice',
        category: 'community',
        title: 'Alice Post',
        body: 'Post body here',
        city: 'Dar es Salaam',
        visibility: 'public',
        likesCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });

    const bobDb = verifiedAuth('bob', 'bob@example.com').firestore();

    // Cross-user private profile read/write denied
    await assertFails(getDoc(doc(bobDb, 'users', 'alice')));
    await assertFails(
      updateDoc(doc(bobDb, 'users', 'alice'), {
        city: 'Hacked',
        updatedAt: serverTimestamp(),
      }),
    );

    // Cross-user public profile update denied
    await assertFails(
      updateDoc(doc(bobDb, 'profiles', 'alice'), {
        bio: 'Impersonated',
        updatedAt: serverTimestamp(),
      }),
    );

    // Cross-user post edit & delete denied
    await assertFails(
      updateDoc(doc(bobDb, 'posts', 'p1'), {
        title: 'Tampered',
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(deleteDoc(doc(bobDb, 'posts', 'p1')));

    // Identity spoofing on post creation denied
    await assertFails(
      setDoc(doc(bobDb, 'posts', 'p-spoof'), {
        authorId: 'alice',
        authorName: 'Alice',
        category: 'community',
        title: 'Spoofed',
        body: 'Spoofed body',
        city: 'Dar es Salaam',
        visibility: 'public',
        likesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('blocks privilege escalation, ghost role fields, and /admins access', async () => {
    const bobDb = verifiedAuth('bob', 'bob@example.com').firestore();

    // Ghost role field on user create denied
    await assertFails(
      setDoc(doc(bobDb, 'users', 'bob'), {
        uid: 'bob',
        displayName: 'Bob',
        email: 'bob@example.com',
        language: 'en',
        themeMode: 'light',
        accentTheme: 'orange',
        autoRotateTheme: true,
        onboardingComplete: false,
        role: 'admin',
        isAdmin: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    // Valid user create succeeds, then role escalation update fails
    await assertSucceeds(
      setDoc(doc(bobDb, 'users', 'bob'), {
        uid: 'bob',
        displayName: 'Bob',
        email: 'bob@example.com',
        language: 'en',
        themeMode: 'light',
        accentTheme: 'orange',
        autoRotateTheme: true,
        onboardingComplete: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );

    await assertFails(
      updateDoc(doc(bobDb, 'users', 'bob'), {
        role: 'admin',
        updatedAt: serverTimestamp(),
      }),
    );

    // Client writes/reads to /admins denied
    await assertFails(
      setDoc(doc(bobDb, 'admins', 'bob'), {
        uid: 'bob',
        role: 'admin',
        grantedAt: serverTimestamp(),
      }),
    );
    await assertFails(getDoc(doc(bobDb, 'admins', 'bob')));
  });

  it('enforces community Master Gate, listing terminal states, and private serviceRequests queries', async () => {
    const aliceDb = verifiedAuth('alice', 'alice@example.com').firestore();
    const bobDb = verifiedAuth('bob', 'bob@example.com').firestore();

    // Orphaned chat message without parent community fails
    await assertFails(
      setDoc(doc(aliceDb, 'communities', 'missing-comm', 'messages', 'm1'), {
        communityId: 'missing-comm',
        senderId: 'alice',
        senderName: 'Alice',
        text: 'Hello',
        visibility: 'public',
        createdAt: serverTimestamp(),
      }),
    );

    // Create community then post message succeeds
    await assertSucceeds(
      setDoc(doc(aliceDb, 'communities', 'dar-tech'), {
        creatorId: 'alice',
        name: 'Dar Tech',
        topic: 'Builders',
        city: 'Dar es Salaam',
        visibility: 'public',
        memberCount: 1,
        createdAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(
      setDoc(doc(bobDb, 'communities', 'dar-tech', 'messages', 'm1'), {
        communityId: 'dar-tech',
        senderId: 'bob',
        senderName: 'Bob',
        text: 'Karibu!',
        visibility: 'public',
        createdAt: serverTimestamp(),
      }),
    );

    // Service requests: only pending allowed on create, owner-scoped query allowed, blanket list denied
    await assertFails(
      setDoc(doc(aliceDb, 'serviceRequests', 'sr-bad'), {
        userId: 'alice',
        serviceType: 'mobile_money',
        recipient: '+255700000001',
        amountTzs: 10000,
        reference: 'Self-completed',
        status: 'completed',
        createdAt: serverTimestamp(),
      }),
    );

    await assertSucceeds(
      setDoc(doc(aliceDb, 'serviceRequests', 'sr-ok'), {
        userId: 'alice',
        serviceType: 'mobile_money',
        recipient: '+255700000001',
        amountTzs: 10000,
        reference: 'Dar Studio',
        status: 'pending',
        createdAt: serverTimestamp(),
      }),
    );

    // Owner-scoped query succeeds; cross-user query fails
    await assertSucceeds(
      getDocs(query(collection(aliceDb, 'serviceRequests'), where('userId', '==', 'alice'))),
    );
    await assertFails(getDocs(collection(bobDb, 'serviceRequests')));
    await assertFails(
      updateDoc(doc(aliceDb, 'serviceRequests', 'sr-ok'), {
        status: 'completed',
      }),
    );
  });
}
  it('requires one verified-user like/view record per counter increment and records listing reservations', async () => {
    const aliceDb = verifiedAuth('alice', 'alice@example.com').firestore();
    const bobDb = verifiedAuth('bob', 'bob@example.com').firestore();

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'posts', 'post-1'), {
        authorId: 'alice', authorName: 'Alice', category: 'community',
        title: 'A valid post', body: 'A sufficiently long post body',
        city: 'Dar es Salaam', visibility: 'public', likesCount: 0,
        createdAt: new Date(), updatedAt: new Date(),
      });
      await setDoc(doc(db, 'videos', 'video-1'), {
        creatorId: 'alice', creatorName: 'Alice', title: 'A valid video',
        category: 'creators', city: 'Dar es Salaam', durationSec: 30,
        thumbnailUrl: 'https://example.com/thumb.jpg', visibility: 'public',
        viewsCount: 0, createdAt: new Date(),
      });
      await setDoc(doc(db, 'listings', 'listing-1'), {
        sellerId: 'alice', sellerName: 'Alice', title: 'Valid item',
        description: 'A valid marketplace item', priceTzs: 10000,
        category: 'fashion', city: 'Dar es Salaam',
        imageUrl: 'https://example.com/item.jpg', status: 'available',
        visibility: 'public', createdAt: new Date(), updatedAt: new Date(),
      });
    });

    // Counter-only writes and fake counter increments are rejected.
    await assertFails(updateDoc(doc(aliceDb, 'posts', 'post-1'), {
      likesCount: 1, updatedAt: serverTimestamp(),
    }));
    await assertFails(updateDoc(doc(aliceDb, 'videos', 'video-1'), {
      viewsCount: 1,
    }));

    // A like and its counter increment must be committed atomically.
    await assertSucceeds(runTransaction(aliceDb, async (tx) => {
      tx.set(doc(aliceDb, 'posts', 'post-1', 'likes', 'alice'), {
        userId: 'alice', createdAt: serverTimestamp(),
      });
      tx.update(doc(aliceDb, 'posts', 'post-1'), {
        likesCount: 1, updatedAt: serverTimestamp(),
      });
    }));
    await assertFails(setDoc(doc(aliceDb, 'posts', 'post-1', 'likes', 'alice'), {
      userId: 'alice', createdAt: serverTimestamp(),
    }));
    await assertFails(runTransaction(bobDb, async (tx) => {
      tx.set(doc(bobDb, 'posts', 'post-1', 'likes', 'bob'), {
        userId: 'bob', createdAt: serverTimestamp(),
      });
      // Deliberately omit the matching counter update.
    }));

    // A view is counted once per verified UID, in the same atomic transaction.
    await assertSucceeds(runTransaction(aliceDb, async (tx) => {
      tx.set(doc(aliceDb, 'videos', 'video-1', 'views', 'alice'), {
        userId: 'alice', createdAt: serverTimestamp(),
      });
      tx.update(doc(aliceDb, 'videos', 'video-1'), { viewsCount: 1 });
    }));
    await assertFails(setDoc(doc(aliceDb, 'videos', 'video-1', 'views', 'alice'), {
      userId: 'alice', createdAt: serverTimestamp(),
    }));

    // A reservation must identify the verified buyer; status-only writes fail.
    await assertFails(updateDoc(doc(bobDb, 'listings', 'listing-1'), {
      status: 'reserved', updatedAt: serverTimestamp(),
    }));
    await assertSucceeds(updateDoc(doc(bobDb, 'listings', 'listing-1'), {
      status: 'reserved', reservedBy: 'bob', updatedAt: serverTimestamp(),
    }));
    await assertFails(updateDoc(doc(aliceDb, 'listings', 'listing-1'), {
      status: 'available', reservedBy: 'alice', updatedAt: serverTimestamp(),
    }));
  });
});
