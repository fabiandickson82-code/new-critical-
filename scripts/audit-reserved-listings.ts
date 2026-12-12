import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT;

if (!projectId) {
  throw new Error('Set FIREBASE_PROJECT_ID (or GCLOUD_PROJECT) to the intended Firebase project.');
}

if (getApps().length === 0) {
  initializeApp({
    credential: applicationDefault(),
    projectId,
  });
}

const db = getFirestore();
const reservedListings = await db
  .collection('listings')
  .where('status', '==', 'reserved')
  .get();

const legacyListings = reservedListings.docs.filter((listing) => {
  const reservedBy = listing.get('reservedBy');
  return typeof reservedBy !== 'string' || reservedBy.trim().length === 0;
});

console.log(`Firebase project: ${projectId}`);
console.log(`Reserved listings inspected: ${reservedListings.size}`);
console.log(`Reserved listings missing a valid reservedBy: ${legacyListings.length}`);

if (legacyListings.length > 0) {
  console.log('Document IDs requiring manual review (read-only audit; no data was changed):');
  for (const listing of legacyListings) {
    console.log(listing.id);
  }
} else {
  console.log('No legacy reserved listings missing reservedBy were found.');
}
