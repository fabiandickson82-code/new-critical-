# CRITICAL — Phase 1 Security Hardening

## Scope
This phase is isolated on `phase-1/security-hardening`. The `main` branch is intentionally unchanged.

## Changes
- Likes are recorded under `posts/{postId}/likes/{uid}`.
- Video views are recorded under `videos/{videoId}/views/{uid}`.
- Client counter increments use Firestore transactions and require a verified Firebase user.
- Security rules require each counter increment to be atomically paired with that user's unique record.
- Duplicate like/view records are denied; clients cannot update or delete these records.
- Marketplace reservations record `reservedBy`, require a verified buyer, and only allow the first reservation from an available state.
- Sellers cannot self-reserve their own listing through the buyer reservation path.
- Added emulator tests for counter tampering, duplicate records, unmatched writes, and reservation identity.
- Added per-account local preference storage so one signed-in account does not inherit another account's browser preferences.
- Added Android Gradle application configuration, launcher manifest, WebView host activity, secure AndroidX asset loading, and packaging of the existing Vite `dist` output.
- Added CI checks for TypeScript, production web build, Android debug APK assembly, and Firestore rules emulator tests.

## Verification status
- GitHub Actions on commit `21a3d6362682633169e05c0720e33f6e4a8ceb40` passed TypeScript checking, production build, and Firestore rules tests.
- Later commits add account-specific preference restoration and Android packaging. Their CI checks must pass before Phase 1 is considered verified in full.
- No Firestore rules have been deployed and no changes have been merged into `main`.

## Android notes
- The Android module packages the existing CRITICAL web build; it does not create a replacement app.
- Build the web app first with `npm run build`, then assemble with Gradle: `gradle :app:assembleDebug`.
- The WebView uses AndroidX WebViewAssetLoader and a secure local HTTPS asset origin; file URL access and mixed content are disabled.
- This is an initial Android host scaffold, not release certification. Firebase Google sign-in and file/media upload flows still require device-level verification and may need a native auth/file-picker bridge before public release.
- Release signing is intentionally not configured with a debug keystore. A protected production signing key must be added in the release process.

## Data compatibility
Existing posts/videos retain their current counter fields. Existing reserved listings created before this change may not have a `reservedBy` field; review and backfill those records before applying rules to a production database if those records need to remain editable.
