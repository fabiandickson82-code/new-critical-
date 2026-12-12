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
- CI checks TypeScript, production web build, Firestore rules static analysis, Android debug APK assembly, and Firestore emulator rules tests.
- CI publishes the debug APK as a short-lived artifact for physical-device testing.

## Verification

The latest commit must have a successful GitHub Actions run for every configured check before this phase is marked CI-verified. Review the Actions run attached to the current branch head.

## Items requiring owner/device or production access

- Install the generated debug APK on a physical Android device and verify Google Sign-In, navigation/back behavior, camera/gallery selection, and image/video uploads. Android WebView popup authentication may require a native/browser sign-in bridge depending on the Firebase OAuth configuration.
- Release signing is intentionally not configured; a protected production signing key must be added through a secure release process.
- Existing reserved marketplace records created before `reservedBy` was introduced must be inventoried and backfilled where appropriate before deploying the new Firestore rules.
- Confirm the intended production Firebase project and perform a reviewed deployment of Firestore rules only after data compatibility checks.

## Deployment and merge status

No Firestore rules have been deployed by this work. The pull request remains draft and unmerged. Do not merge to `main` or deploy production rules without explicit owner approval.
