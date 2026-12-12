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
- Community creation, community messaging, and service-request creation derive owner/sender IDs from the active verified Firebase session instead of trusting caller-supplied IDs.
- Post, video, and marketplace listing creation also derive author/creator/seller IDs from the active verified Firebase session. Starter-data seeding uses that same authenticated UID.
- Firebase diagnostics avoid logging raw SDK messages, email addresses, UIDs, provider details, or document IDs.
- Firebase connectivity checks distinguish server responses from offline/unavailable failures.

### Android packaging and CI
- Android packages the existing Vite web build in a secure WebView using AndroidX WebViewAssetLoader and a local HTTPS asset origin.
- File/content URL access and mixed content are disabled; Android backup is disabled.
- Android WebView exposes the system file chooser callback for web pages that request files.
- CI checks TypeScript, production web build, Firestore rules static analysis, Firestore and Storage emulator tests, Android debug APK assembly, and APK artifact upload.

## Phase 1 closeout checklist

| Requirement | Status | Evidence / remaining action |
|---|---|---|
| CI and APK build | PASS | PR CI run #103 on source commit `6991779e143d08edaca54ebb4ca2c229f41b3994`; all 15 workflow steps passed. |
| Final code review and automated tests | PASS (CI scope) | TypeScript, Firestore rules static analysis, production build, Firestore emulator tests, and Storage emulator tests passed. Manual physical-device review remains open. |
| Google Sign-In on Android | BLOCKED — device/config required | Current web auth uses Firebase `signInWithPopup()`; this is not proof of supported Google OAuth inside Android WebView. Implement/confirm a supported Android OAuth flow and verify Firebase Android app identity plus signing fingerprints. |
| APK on a physical Android device | PENDING — owner device required | Install and test the debug APK on a real device, including launch, sign-in, navigation, and media/file picker flows. |
| Marketplace legacy-data audit | PENDING — project credentials required | Run the read-only `npm run audit:reserved` against the explicitly confirmed Firebase project. Review any reserved listings missing `reservedBy`; no backfill has been performed. |
| Release signing and deployment readiness | PARTIAL / NOT RELEASE-READY | Debug APK is built. Production signing key is intentionally not configured. Confirm protected release signing and Firebase project/rules review before release. |
| Final report and verified checklist | COMPLETE | This document records the CI evidence and all outstanding owner-side gates. |

## Latest automated verification
- Pull Request CI run #103 completed successfully for source commit `6991779e143d08edaca54ebb4ca2c229f41b3994`.
- Passed steps: TypeScript check, Firestore rules static analysis, production build, Firestore security rules emulator tests, Firebase Storage security rules emulator tests, Android debug APK build, and artifact upload.
- Artifact: `critical-android-debug`, 5,465,533 bytes, SHA-256 `d99c1f7ddbc6b6fad20d81604083c8a067953575d10f4184ca69b52af5c903e4`. Artifact ID: `16609789109`; expires 2026-12-19 09:45:56 UTC.
- CI run #95 failed earlier at TypeScript because the pull-request merge ref contained stale `userId` references in starter-data seeding. The current PR head was corrected; run #103 verifies the corrected source and all subsequent CI stages.

## Owner/device and production gates

### Google Sign-In on Android
The web client currently calls Firebase `signInWithPopup()`. Embedded WebViews can be rejected by Google's OAuth policy. The Android package needs a supported native/browser OAuth flow and Firebase configuration, including the correct Android app identity and signing certificate fingerprints. Do not treat a successful APK build as proof that Google Sign-In works on a physical device.

### Media uploads
- Firebase Storage rules and a client uploader are implemented for verified users' marketplace images (JPEG/PNG/WebP, max 5 MB) and creator videos (MP4/WebM, max 100 MB). The composers support file selection, upload progress, and resulting download URLs.
- Storage rules deny unauthenticated, unverified, cross-user, unsupported-type, oversized, metadata-update, and list requests. Public object reads are allowed for media URLs.
- Cloud Storage Rules' `update` operation applies to metadata updates. Uploading file contents to an existing path is evaluated as `create`; therefore `allow update: if false` does not guarantee that an existing object cannot be overwritten. Random UUID paths reduce normal collisions. Strict immutable-object enforcement against a malicious client requires a trusted backend using a create-only generation precondition such as `ifGenerationMatch=0`.

### Existing production data and release
- Existing reserved marketplace records created before `reservedBy` was introduced must be inventoried and reviewed before deploying the new Firestore rules.
- The read-only inventory command is `npm run audit:reserved`. It requires Application Default Credentials with read access to the explicitly selected Firebase project. No production audit has been run and no data has been modified.
- Release signing is intentionally not configured; a protected production signing key must be added through a secure release process.
- Confirm the intended production Firebase project and review rules/data compatibility before deployment.

## Deployment and merge status
No Firestore rules have been deployed by this work. Pull Request #1 remains draft and unmerged. The `main` branch remains unchanged. Do not merge to `main` or deploy production rules without explicit owner approval.
