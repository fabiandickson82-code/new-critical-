import fs from 'node:fs';
import path from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteObject, getBytes, listAll, ref, updateMetadata, uploadBytes } from 'firebase/storage';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'critical-storage-test';
let testEnv: RulesTestEnvironment;

function verifiedStorage(uid: string) {
  return testEnv.authenticatedContext(uid, {
    email: `${uid}@example.com`,
    email_verified: true,
  }).storage();
}

function unverifiedStorage(uid: string) {
  return testEnv.authenticatedContext(uid, {
    email: `${uid}@example.com`,
    email_verified: false,
  }).storage();
}

beforeAll(async () => {
  const rules = fs.readFileSync(path.resolve(process.cwd(), 'storage.rules'), 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    storage: {
      rules,
      host: '127.0.0.1',
      port: 9199,
    },
  });
});

beforeEach(async () => {
  await testEnv.clearStorage();
});

afterAll(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

describe('CRITICAL Firebase Storage Security Rules', () => {
  it('allows a verified owner to upload a JPEG marketplace image', async () => {
    const storage = verifiedStorage('alice');
    const file = new Blob(['valid image bytes'], { type: 'image/jpeg' });

    await assertSucceeds(
      uploadBytes(ref(storage, 'users/alice/marketplace/listing_1'), file),
    );
  });

  it('denies unauthenticated, unverified, and cross-user uploads', async () => {
    const file = new Blob(['valid image bytes'], { type: 'image/jpeg' });

    await assertFails(
      uploadBytes(
        ref(testEnv.unauthenticatedContext().storage(), 'users/alice/marketplace/listing_2'),
        file,
      ),
    );
    await assertFails(
      uploadBytes(ref(unverifiedStorage('alice'), 'users/alice/marketplace/listing_3'), file),
    );
    await assertFails(
      uploadBytes(ref(verifiedStorage('bob'), 'users/alice/marketplace/listing_4'), file),
    );
  });

  it('rejects unsupported MIME types, empty files, and oversized images', async () => {
    const storage = verifiedStorage('alice');

    await assertFails(
      uploadBytes(
        ref(storage, 'users/alice/marketplace/not_an_image'),
        new Blob(['not an image'], { type: 'application/octet-stream' }),
      ),
    );
    await assertFails(
      uploadBytes(
        ref(storage, 'users/alice/marketplace/empty_image'),
        new Blob([], { type: 'image/jpeg' }),
      ),
    );
    await assertFails(
      uploadBytes(
        ref(storage, 'users/alice/marketplace/large_image'),
        new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/jpeg' }),
      ),
    );
  });

  it('allows a verified owner to upload MP4 video within the limit', async () => {
    const storage = verifiedStorage('creator');
    const file = new Blob(['video bytes'], { type: 'video/mp4' });

    await assertSucceeds(
      uploadBytes(ref(storage, 'users/creator/videos/video_1'), file),
    );
  });

  it('rejects a non-video upload in the videos namespace', async () => {
    const storage = verifiedStorage('creator');

    await assertFails(
      uploadBytes(
        ref(storage, 'users/creator/videos/video_2'),
        new Blob(['image bytes'], { type: 'image/jpeg' }),
      ),
    );
  });

  it('allows public object reads but denies listing and metadata updates', async () => {
    const ownerStorage = verifiedStorage('alice');
    const objectRef = ref(ownerStorage, 'users/alice/marketplace/public_image');
    await uploadBytes(objectRef, new Blob(['image'], { type: 'image/png' }));

    const publicStorage = testEnv.unauthenticatedContext().storage();
    await assertSucceeds(getBytes(ref(publicStorage, 'users/alice/marketplace/public_image')));
    await assertFails(
      listAll(ref(publicStorage, 'users/alice/marketplace')),
    );
    await assertFails(
      updateMetadata(objectRef, { cacheControl: 'public,max-age=60' }),
    );
  });

  it('allows the verified owner to delete their own object only', async () => {
    const aliceStorage = verifiedStorage('alice');
    const aliceRef = ref(aliceStorage, 'users/alice/marketplace/delete_me');
    await uploadBytes(aliceRef, new Blob(['image'], { type: 'image/png' }));

    await assertFails(
      deleteObject(ref(verifiedStorage('bob'), 'users/alice/marketplace/delete_me')),
    );
    await assertSucceeds(deleteObject(aliceRef));
  });

  it('denies writes outside the approved media namespaces', async () => {
    await assertFails(
      uploadBytes(
        ref(verifiedStorage('alice'), 'admin/privileged_object'),
        new Blob(['data'], { type: 'application/octet-stream' }),
      ),
    );
  });
});
