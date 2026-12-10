# Security and access model — IPL Auction Showdown

## Public experience
- No account is required to open the homepage, published rounds, player catalogue, coach catalogue, live broadcast, franchise directory, or rulebook.
- Player and auction summary collections are publicly readable. The 22-coach catalogue is embedded in the release. Do not store private scouting, personal, or confidential data in public-readable Firestore documents.
- Staff workspace controls are not rendered for anonymous visitors or other Firebase accounts.

## Authorized staff
- The sole client-side staff identity is `sports@iitmparadox.org`.
- The same exact email is enforced in Firestore Rules, not just hidden in the UI.
- Only that account can create, edit, or delete player catalogue records, auction sets, live-auction state, and franchise/squad operational documents. Coach catalogue changes are source-code updates, not Firestore CRUD.
- Player catalogue import is staff-only and replaces the player catalogue and player auction sets; it preserves the embedded coach catalogue and coach sets.
- Firebase Auth email/password must be enabled and the authorized account provisioned in the project's Firebase Authentication console. The source code contains no password or service-account credential.

## Firestore rules
- Public `read` for `/players`, `/sets`, `/activeAuctions`, and `/squads`. Coach catalogue records are compiled into `src/lib/coach-catalogue.ts`; legacy Firestore `/coaches` reads and writes are denied.
- `create/update/delete` for those collections requires an authenticated token whose email exactly matches `sports@iitmparadox.org`.
- `/users/{uid}` remains user-scoped and cannot self-assign `admin`, `isAdmin`, `role`, or `permissions`.
- There is no catch-all allow rule. Unmatched collections are denied by default.
- Do **not** change operational collections to anonymous write access. Anyone with public writes could alter the hammer result, bids, lot status, budgets, rosters, or delete catalogue data. “No login to view/use the public portal” is not equivalent to “unauthenticated Firestore administrator.”

## Required deployment steps
1. Deploy the included `firestore.rules` to the exact Firebase project used by the app. ZIP changes do not update live Firebase rules.
2. Confirm `sports@iitmparadox.org` exists in Firebase Authentication and can sign in using email/password.
3. Confirm the app's Firebase project configuration points to that same project.
4. Test anonymous reads and denied writes; test staff CRUD/import/auction control; test another signed-in email is denied in Firebase Emulator Suite.
5. Restrict the Firebase Web API key in Google Cloud Console by HTTP referrers and API allowlist. The web API key is expected to be client-visible; it is not a secret credential.
6. Review Firebase Auth authorized domains, password policy, recovery and provider settings.
7. Run `npm ci`, `npm run verify`, `npm run typecheck`, and `npm run build` in a clean Node environment and smoke-test deployed routes.

## DevTools / Inspect
Browser DevTools cannot be securely disabled from a website. Client-side blockers are bypassable and impair accessibility/debugging; they do not protect Firebase. Firestore authorization rules are the meaningful control.

## Scope
This is source/configuration hardening, not a penetration test, Firebase deployment, or live production validation.
