# CRITICAL — Phase 1: Security & Stability

## Scope and safety
This phase improves the existing CRITICAL application in the isolated branch `phase-1/security-hardening`. It does not replace the app, rename it, or intentionally remove existing features. The `main` branch remains unchanged until the owner explicitly approves merging.

## Implemented changes

### Firestore security
- Likes are recorded at `posts/{postId}/likes/{uid}`; video views are recorded at `videos/{videoId}/views/{uid}`.
- Like/view records are unique per verified user and paired atomically with their corresponding counter increment.
- Direct counter manipulation, duplicate records, and unmatched counter/record writes are denied by rules.
- Marketplace reservations identify the verified buyer through `reservedBy`; only an available listing can be reserved, and sellers cannot reserve their own listing through the buyer path.
- Administrative role registry `admins` is inaccessible to client SDKs.
- Emulator tests cover authentication, ownership, role escalation, service request privacy, counter integrity, duplicate records, and reservation rules.

### Client and account stability
- Browser preferences are stored per authenticated UID, separating guest preferences from signed-in accounts.
- Authentication event generations prevent stale asynchronous account lookups from overwriting the current session after a rapid account switch.
- Firebase and authentication diagnostics avoid logging raw SDK error messages, email addresses, UIDs, provider details, or document IDs.
- Firebase connectivity checks distinguish server responses from offline/unavailable failures.

### Android packaging and CI
- Android packages the existing Vite web build in a secure WebView using AndroidX WebViewAssetLoader and a local HTTPS asset origin.
- File/content URL access and mixed content are disabled; backup is disabled.
- Android WebView now exposes the system file chooser callback for web pages that request files.
- CI checks TypeScript, production web build, Firestore rules static analysis, Android debug APK assembly, and Firestore emulator rules tests.
- CI publishes the debug APK as a short-lived artifact for device testing.

## Verification status
- Pull Request CI run #57 for commit `c58a89f` completed successfully: TypeScript, Firestore rules static analysis, production build, Firestore emulator tests, Android debug APK build, and artifact upload all passed.
- The run produced artifact `critical-android-debug` (approximately 5.45 MB), available until 2026-12-19.
- A separate push-triggered run #56 was still in progress at the time of this update; the successful PR run is the completed verification result for that commit.

## Items requiring owner/device or production access

### Google Sign-In on Android
- The web client currently uses Firebase `signInWithPopup()`. Embedded WebViews can be rejected by Google's OAuth policy. The Android package needs a supported native/browser OAuth flow and Firebase configuration (including the correct Android app identity and signing certificate fingerprints) before Google Sign-In can be marked verified.
- Do not treat a successful APK build as proof that Google Sign-In works on a physical device.

### Media uploads
- The native WebView file chooser callback is implemented, but the current app UI does not yet implement a real media picker/upload flow: marketplace cards use bundled preset images, and the video composer uses preset cover images and metadata rather than uploading video files.
- No Firebase Storage upload client or Storage security rules were found in this repository branch. Therefore, image/video upload is not yet a feature that can be device-tested end-to-end. Adding real uploads would require a deliberate product change, Firebase Storage rules, file type/size validation, upload progress/error handling, and device tests.

### Existing production data and release
- Existing reserved marketplace records created before `reservedBy` was introduced must be inventoried and backfilled where appropriate before deploying the new Firestore rules.
- The read-only inventory command is `npm run audit:reserved`; it requires credentials with read access to the explicitly selected Firebase project. No production audit has been run and no data has been modified.
- Release signing is intentionally not configured; a protected production signing key must be added through a secure release process.
- Confirm the intended production Firebase project and perform a reviewed deployment of Firestore rules only after data compatibility checks.

## Deployment and merge status
No Firestore rules have been deployed by this work. The pull request remains draft and unmerged. Do not merge to `main` or deploy production rules without explicit owner approval.
