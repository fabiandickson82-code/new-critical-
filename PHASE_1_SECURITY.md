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
- Android Google Sign-In now uses Credential Manager and Google ID token credentials, then exchanges the ID token through Firebase JS `signInWithCredential()`; the native WebMessageListener is restricted to the packaged HTTPS origin and main frame.
- The OAuth Web client ID is injected at build time through `GOOGLE_WEB_CLIENT_ID` (Gradle property or environment variable); no OAuth client ID or secret is committed.
- Release signing can be enabled with the four protected inputs `CRITICAL_RELEASE_STORE_FILE`, `CRITICAL_RELEASE_STORE_PASSWORD`, `CRITICAL_RELEASE_KEY_ALIAS`, and `CRITICAL_RELEASE_KEY_PASSWORD`; without all four, release builds remain unsigned.
- CI checks TypeScript, production web build, Firestore rules static analysis, Firestore and Storage emulator tests, Android debug APK assembly, and APK artifact upload.

## Phase 1 closeout checklist

| Requirement | Status | Evidence / remaining action |
|---|---|---|
| CI and APK build | PASS | PR CI run #103 on source commit `6991779e143d08edaca54ebb4ca2c229f41b3994`; all 15 workflow steps passed. |
| Final code review and automated tests | PASS (CI scope) | TypeScript, Firestore rules static analysis, production build, Firestore emulator tests, and Storage emulator tests passed. Manual physical-device review remains open. |
| Google Sign-In on Android | IMPLEMENTED IN CODE; CONFIG/DEVICE TEST PENDING | Native Credential Manager flow and origin-restricted WebMessageListener are implemented. Configure the Google OAuth Web client ID as `GOOGLE_WEB_CLIENT_ID`, enable Google provider in Firebase Auth, register Android package `com.aistudio.critical.tzmkpq.debug` with its debug signing SHA-1/SHA-256 in Google/Firebase, then verify on a real device. |
| APK on a physical Android device | PENDING — owner device required | Install and test the debug APK on a real device, including launch, sign-in, navigation, and media/file picker flows. |
| Marketplace legacy-data audit | PENDING — project credentials required | Run the read-only `npm run audit:reserved` against the explicitly confirmed Firebase project. Review any reserved listings missing `reservedBy`; no backfill has been performed. |
| Release signing and deployment readiness | SIGNING SUPPORT IMPLEMENTED; KEY PENDING | Gradle supports protected release signing inputs. The actual keystore/passwords must be supplied securely by the owner; do not commit them. Firebase project/rules review remains required before release. |
| Final report and verified checklist | COMPLETE | This document records the CI evidence and all outstanding owner-side gates. |

## Latest automated verification
- Pull Request CI run #103 completed successfully for source commit `6991779e143d08edaca54ebb4ca2c229f41b3994` (baseline before the native Google Sign-In and release-signing additions).
- The current branch head includes native Google Sign-In and protected release-signing support. CI run #110 was triggered for that code; its result must be checked before treating the latest code as verified.
- Passed steps: TypeScript check, Firestore rules static analysis, production build, Firestore security rules emulator tests, Firebase Storage security rules emulator tests, Android debug APK build, and artifact upload.
- Artifact: `critical-android-debug`, 5,465,533 bytes, SHA-256 `d99c1f7ddbc6b6fad20d81604083c8a067953575d10f4184ca69b52af5c903e4`. Artifact ID: `16609789109`; expires 2026-12-19 09:45:56 UTC.
- CI run #95 failed earlier at TypeScript because the pull-request merge ref contained stale `userId` references in starter-data seeding. The current PR head was corrected; run #103 verifies the corrected source and all subsequent CI stages.

## Owner/device and production gates

### Google Sign-In on Android
- Android now requests a Google ID token through Credential Manager. The token is exchanged for a Firebase credential by the existing web client, so the rest of the app continues using the same Firebase Auth session.
- The bridge uses AndroidX WebMessageListener restricted to `https://appassets.androidplatform.net` and the main frame; it does not expose a JavaScript interface to arbitrary frames.
- Supply the OAuth Web client ID at build time using `GOOGLE_WEB_CLIENT_ID` (for example, a Gradle property or environment variable). Do not commit it if your project policy treats it as configuration material; never commit client secrets.
- In Google Cloud/Firebase, enable Google as a Firebase Authentication provider and register the Android package IDs and signing certificate fingerprints for the debug and release variants. Debug package ID is `com.aistudio.critical.tzmkpq.debug`; release package ID is `com.aistudio.critical.tzmkpq`.
- Install the resulting APK and verify account selection, cancellation, successful Firebase sign-in, sign-out, and a second sign-in on a physical device. Code implementation alone does not prove provider configuration or device behavior.

### Media uploads
- Firebase Storage rules and a client uploader are implemented for verified users' marketplace images (JPEG/PNG/WebP, max 5 MB) and creator videos (MP4/WebM, max 100 MB). The composers support file selection, upload progress, and resulting download URLs.
- Storage rules deny unauthenticated, unverified, cross-user, unsupported-type, oversized, metadata-update, and list requests. Public object reads are allowed for media URLs.
- Cloud Storage Rules' `update` operation applies to metadata updates. Uploading file contents to an existing path is evaluated as `create`; therefore `allow update: if false` does not guarantee that an existing object cannot be overwritten. Random UUID paths reduce normal collisions. Strict immutable-object enforcement against a malicious client requires a trusted backend using a create-only generation precondition such as `ifGenerationMatch=0`.

### Existing production data and release
- Existing reserved marketplace records created before `reservedBy` was introduced must be inventoried and reviewed before deploying the new Firestore rules.
- The read-only inventory command is `npm run audit:reserved`. It requires Application Default Credentials with read access to the explicitly selected Firebase project. No production audit has been run and no data has been modified.
- Gradle release signing is wired to protected inputs: `CRITICAL_RELEASE_STORE_FILE`, `CRITICAL_RELEASE_STORE_PASSWORD`, `CRITICAL_RELEASE_KEY_ALIAS`, and `CRITICAL_RELEASE_KEY_PASSWORD`. The keystore and passwords have not been supplied or used; no signed release APK has been produced.
- Confirm the intended production Firebase project and review rules/data compatibility before deployment.

## Deployment and merge status
No Firestore rules have been deployed by this work. Pull Request #1 remains draft and unmerged. The `main` branch remains unchanged. Do not merge to `main` or deploy production rules without explicit owner approval.
