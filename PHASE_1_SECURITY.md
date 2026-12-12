# CRITICAL — Phase 1 Security Hardening

## Scope
This phase is isolated on `phase-1/security-hardening`. The `main` branch is intentionally unchanged.

## Changes
- Likes are now recorded under `posts/{postId}/likes/{uid}`.
- Video views are now recorded under `videos/{videoId}/views/{uid}`.
- Client counter increments use Firestore transactions and require a verified Firebase user.
- Security rules require each counter increment to be atomically paired with that user's unique record.
- Duplicate like/view records are denied; clients cannot update or delete these records.
- Marketplace reservations record `reservedBy`, require a verified buyer, and only allow the first reservation from an available state.
- Sellers cannot self-reserve their own listing through the buyer reservation path.
- Added emulator tests for counter tampering, duplicate records, unmatched writes, and reservation identity.
- Added a GitHub Actions workflow for TypeScript checking, production build, and Firestore rules tests.

## Verification status
The changes are committed to this branch. They have **not** yet been executed in a local Firebase emulator or GitHub Actions run from this session. Do not deploy the new Firestore rules until the CI workflow passes.

## Data compatibility
Existing posts/videos retain their current counter fields. Existing reserved listings created before this change may not have a `reservedBy` field; review and backfill those records before applying rules to a production database if those records need to remain editable.
