# Phase 2 — Core Architecture & Backend

## Objective
Strengthen the existing CRITICAL application architecture and backend without replacing the app, changing its identity, discarding working features, or migrating user data unnecessarily.

## Working rules
- Continue from the Phase 1 security-hardening branch; Phase 1 remains open for environment/device verification.
- Keep all Phase 2 work isolated on `phase-2/core-architecture`.
- Do not merge to `main`, deploy production rules, or change production data as part of this phase.
- Audit before implementation; make incremental changes; add/adjust tests; run CI; document verified outcomes.
- Defer tasks that require owner credentials, a physical Android device, production access, or a signing keystore to the consolidated final verification gate after Phase 10.

## Repository architecture observed at Phase 2 kickoff
- Frontend: React 19 + TypeScript + Vite.
- Backend: Express server in `server.ts`, with Firebase Admin token verification and Gemini AI chat endpoints.
- Data/auth client: Firebase JS SDK in `src/lib/firebase.ts`; Firestore operations are grouped in `src/lib/firestoreData.ts`.
- Data model reference: `firebase-blueprint.json`.
- Firestore indexes: `firestore.indexes.json`.
- Backend tests: `server.ai.test.ts`; Firestore and Storage rules have emulator test suites.
- The AI request rate limiters currently keep state in process memory. This is adequate only as a per-process guard; it is not a shared quota across multiple server instances and resets when a process restarts. Do not represent it as a distributed production quota.

## Phase 2 work plan

### 2.1 Architecture and contracts
- [x] Add a dedicated Phase 2 CI workflow for TypeScript, backend API tests, and production build.
- [x] Add a dedicated `npm run test:server` command for the Express/Gemini backend suite.
- Map current frontend-to-backend calls and document each route, request shape, response shape, authentication requirement, and error code.
- Define shared TypeScript request/response types for API boundaries.
- Preserve existing endpoint behavior unless a compatibility-safe correction is justified and tested.

### 2.2 Backend validation and error handling
- [x] Add a single API-boundary validator for message, supported language codes (en/sw/fr), history structure/size, and city context.
- [x] Return stable validation error codes for invalid message, language, history, and context.
- Centralize validation for remaining routes and JSON parser errors.
- Reject malformed and oversized input consistently.
- Keep provider diagnostics and secrets out of client responses and logs.
- Add tests for malformed JSON, unexpected field types, boundary lengths, unknown language codes, and provider failure cases.

### 2.3 Authentication and request lifecycle
- Review token verification, verified-email enforcement, request identity derivation, and async error handling.
- Ensure every protected route uses the same authentication middleware.
- Add tests for missing, malformed, forged, expired, and unverified tokens using injected test dependencies where possible.

### 2.4 Rate limits and reliability
- Document current per-process rate limiting and its deployment limitations.
- Separate rate-limit policy from transport handlers so a shared store can be introduced later without rewriting routes.
- Keep timeout, retry, fallback-model, and quota behavior bounded and observable.
- Do not add a production Redis/hosted dependency without confirming deployment support and credentials.

### 2.5 Firestore data access and query readiness
- [x] Move ordering of posts, videos, listings, communities, messages, and service requests into Firestore queries before applying limits; avoid sorting only the already-limited subset in the browser.
- [x] Confirm existing composite indexes cover the visibility/createdAt feeds, community messages, and userId/createdAt service-request query patterns.
- Review remaining data access functions, pagination, ordering, indexes, and query limits.
- Identify repeated query logic and safe opportunities for reusable typed helpers.
- Avoid broad schema migrations or destructive data changes.
- Preserve existing Firestore collections and user data.

### 2.6 Configuration and operational readiness
- Validate required server configuration at startup with safe, actionable messages.
- Distinguish liveness from readiness without exposing secrets or sensitive project details.
- Keep client-safe Firebase configuration separate from server-only secrets.

## Phase 2 implementation log\n\n### Completed in the initial implementation pass\n- Express AI chat payload validation is centralized in `validateAiChatPayload()`; invalid language codes and malformed history/context are rejected instead of silently coerced.\n- Firestore list subscriptions now request deterministic chronological ordering from the server before limits are applied, reducing unnecessary client sorting and preventing arbitrary subsets from being sorted after retrieval.\n- Added focused unit coverage for valid normalization and invalid message/language/history/context payloads.\n- Added a dedicated backend test script and Phase 2 GitHub Actions workflow.\n\n### Verification status\n- CI is triggered by pushes to `phase-2/**`. The first run exposed a workflow setup issue because this repository has no committed npm lockfile; the cache option was removed and a fresh verification run is required. Do not mark these changes verified until the run completes.\n- No production database, Firebase rules, secrets, or user data were changed.\n\n## Acceptance criteria
- Existing production web build and TypeScript checks pass.
- Backend tests cover API validation, auth boundaries, rate limits, AI timeout/retry/fallback behavior, and safe errors.
- Firestore/Storage emulator tests continue to pass.
- No secret is committed; no production data/rules are changed.
- API and architecture documentation matches the implemented behavior.
- Phase 2 is marked complete only after its code changes and automated checks pass. Environment-dependent deployment verification remains in the final Phase 10 gate.

## Deferred final verification register
- Configure and physically test Android Google Sign-In and media/file picking.
- Complete the read-only production marketplace reservation audit with owner-authorized credentials.
- Supply protected release keystore/signing inputs and produce/verify a signed release artifact.
- Complete final Firebase project/rules review, release readiness checks, and owner approval before production deployment.
