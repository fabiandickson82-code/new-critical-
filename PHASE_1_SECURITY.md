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
- Community creation, community messaging, and service-request creation now derive owner/sender IDs from the active verified Firebase session instead of trusting caller-supplied IDs; Firestore rules remain the authoritative enforcement layer.
- Post, video, and marketplace listing creation now also derive author/creator/seller IDs from the active verified Firebase session. Starter-data seeding uses that same authenticated UID rather than its legacy caller-supplied UID argument.
- Firebase and authentication diagnostics avoid logging raw SDK error messages, email addresses, UIDs, provider details, or document IDs.
- Firebase connectivity checks distinguish server responses from offline/unavailable failures.

### Android packaging and CI
- Android packages the existing Vite web build in a secure WebView using AndroidX WebViewAssetLoader and a local HTTPS asset origin.
- File/content URL access and mixed content are disabled; backup is disabled.
- Android WebView now exposes the system file chooser callback for web pages that request files.
- CI checks TypeScript, production web build, Firestore rules static analysis, Firestore and Storage emulator rules tests, Android debug APK assembly, and APK artifact upload.
- CI publishes the debug APK as a short-lived artifact for device testing.

## Verification status
- Pull Request CI run #81 for commit `3438396b4c94cb3f47ea6bbfe0b99254ccc8ed5e` completed successfully. TypeScript, Firestore rules static analysis, production build, Firestore emulator tests, Storage emulator tests, Android debug APK assembly, and artifact upload all passed.
- The run produced artifact `critical-android-debug` (5,465,355 bytes; SHA-256 `05a04bc69f4d2a5770bdc041939de30b60035c4032b59f09de5e94933abe7c82`), available until 2026-12-19 09:33 UTC.
- This CI result validates the PR head only; physical-device tests, Google Sign-In, production-data audit, and release signing remain outstanding.

## Items requiring owner/device or production access

### Google Sign-In on Android
- The web client currently uses Firebase `signInWithPopup()`. Embedded WebViews can be rejected by Google's OAuth policy. The Android package needs a supported native/browser OAuth flow and Firebase configuration (including the correct Android app identity and signing certificate fingerprints) before Google Sign-In can be marked verified.
- Do not treat a successful APK build as proof that Google Sign-In works on a physical device.

### Media uploads
- Firebase Storage rules and a client uploader are implemented for verified users' marketplace images (JPEG/PNG/WebP, max 5 MB) and creator videos (MP4/WebM, max 100 MB). The marketplace composer and video composer now select files, show upload progress, and store the resulting download URLs.
- Storage rules deny unauthenticated, unverified, cross-user, unsupported-type, oversized, metadata-update, and list requests. Public object reads are allowed for media URLs.
- Important platform limitation: Cloud Storage Security Rules' `update` operation applies to metadata updates. Uploading file contents to an existing path is evaluated as a `create` operation, so `allow update: if false` does not guarantee that an existing object cannot be overwritten. The uploader generates a cryptographically random UUID for each object path to avoid normal collisions. If strict immutable-object enforcement is required against a malicious client, uploads must be mediated by a trusted backend using a create-only generation precondition (for example, `ifGenerationMatch=0`); do not claim client rules alone provide that guarantee.
- Storage emulator testing exposed this behavior; the test suite now checks the supported denial of metadata updates and listing rather than asserting that uploadBytes overwrites are blocked.

### Existing production data and release
- Existing reserved marketplace records created before `reservedBy` was introduced must be inventoried and backfilled where appropriate before deploying the new Firestore rules.
- The read-only inventory command is `npm run audit:reserved`; it requires credentials with read access to the explicitly selected Firebase project. No production audit has been run and no data has been modified.
- Release signing is intentionally not configured; a protected production signing key must be added through a secure release process.
- Confirm the intended production Firebase project and perform a reviewed deployment of Firestore rules only after data compatibility checks.

## Deployment and merge status
No Firestore rules have been deployed by this work. The pull request remains draft and unmerged. Do not merge to `main` or deploy production rules without explicit owner approval.
