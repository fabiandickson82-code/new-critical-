import { getDownloadURL, getStorage, ref, uploadBytesResumable } from 'firebase/storage';
import { auth } from './firebase';

export type UserMediaKind = 'marketplace' | 'videos';

export const MEDIA_UPLOAD_LIMITS = {
  marketplace: 5 * 1024 * 1024,
  videos: 100 * 1024 * 1024,
} as const;

const ALLOWED_MEDIA_TYPES: Record<UserMediaKind, readonly string[]> = {
  marketplace: ['image/jpeg', 'image/png', 'image/webp'],
  videos: ['video/mp4', 'video/webm'],
};

const storage = getStorage();

export interface MediaUploadResult {
  downloadUrl: string;
  storagePath: string;
}

export async function uploadUserMedia(
  userId: string,
  file: File,
  kind: UserMediaKind,
  onProgress?: (progressPercent: number) => void,
): Promise<MediaUploadResult> {
  const currentUser = auth.currentUser;

  if (!currentUser || currentUser.uid !== userId || !currentUser.emailVerified) {
    throw new Error('A verified signed-in account is required to upload media.');
  }

  if (!ALLOWED_MEDIA_TYPES[kind].includes(file.type)) {
    throw new Error('This media format is not supported.');
  }

  if (file.size <= 0 || file.size > MEDIA_UPLOAD_LIMITS[kind]) {
    throw new Error('The selected file is empty or exceeds the upload size limit.');
  }

  if (!globalThis.crypto?.randomUUID) {
    throw new Error('Secure file naming is not supported on this device.');
  }

  const objectName = globalThis.crypto.randomUUID();
  const storagePath = `users/${userId}/${kind}/${objectName}`;
  const objectRef = ref(storage, storagePath);
  const task = uploadBytesResumable(objectRef, file, {
    contentType: file.type,
    customMetadata: {
      ownerUid: userId,
    },
  });

  await new Promise<void>((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        const progress = snapshot.totalBytes > 0
          ? (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          : 0;
        onProgress?.(Math.min(100, Math.max(0, progress)));
      },
      reject,
      resolve,
    );
  });

  const downloadUrl = await getDownloadURL(task.snapshot.ref);
  return {
    downloadUrl,
    storagePath: task.snapshot.ref.fullPath,
  };
}
