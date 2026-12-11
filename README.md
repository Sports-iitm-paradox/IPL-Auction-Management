# IPL Auction Showdown — Margazhi’27

A Next.js 15 + Firebase portal for **IPL Auction Showdown — Paradox in Margazhi’27**, with public player/coach catalogues, live auction presentations, franchise summaries and a restricted staff control surface.

## Requirements

- Node.js 20+ (Node 22 recommended)
- npm
- Firebase project with Authentication (Email/Password) and Firestore enabled

## Local development

```bash
npm ci
npm run dev
```

The app is served at `http://localhost:9002`.

## Validation and production build

```bash
npm run verify
npm run typecheck
npm run build
npm start
```

`npm run verify` checks the embedded coach catalogue, staff identity/rules alignment, and local source import paths. GitHub Actions runs verification, typecheck, and a production build on pushes and pull requests.

## Firebase setup

1. Set the Firebase client configuration in `src/firebase/config.ts` to your project.
2. Enable Email/Password authentication and provision the designated operator account `sports@iitmparadox.org`.
3. Deploy the repository rules:

   ```bash
   firebase login
   firebase deploy --only firestore:rules --project YOUR_FIREBASE_PROJECT_ID
   ```

4. Add the production and local development hostnames to Firebase Authentication authorized domains.
5. Restrict the browser API key by HTTP referrer and API allowlist in Google Cloud Console. A Firebase browser API key is not a server secret; Firestore rules are the authorization boundary.

## Catalogue model

- **Players:** 208 source records; the player CSV is available at `public/catalogues/player-catalogue.csv`. Authorized staff can import a replacement through Import Centre. The import replaces player documents and player auction sets only; coach data is preserved.
- **Coaches / Set 43:** 22 official records are embedded in `src/lib/coach-catalogue.ts`, derived from the supplied official coach CSV. Set 43 is a virtual catalogue-backed set (`coach-set-43`) and can be hosted without creating a duplicate Firestore `/sets` document. The coach directory and custom coach Set Builder use this static source. To update the official pool, edit the embedded data and rebuild. The legacy Firestore `/coaches` collection is denied in `firestore.rules`.
- **Auction sets:** stored in Firestore `/sets`, tagged by `assetType` (`player` or `coach`). The public app can read sets; only the designated operator can write them.

## Event rulebook and brand

- The complete official 28-page event rulebook is served from `public/docs/ipl-auction-showdown-rulebook.pdf` and linked on the Rules page.
- The site uses the supplied Margazhi’27 logo assets and brand palette: `#FF69AF`, `#053469`, `#8DABCF`, `#F8E9D9`, and `#FFFFFF`.
- The Rules page is a condensed reference; the PDF remains authoritative in case of discrepancy.

## Public and staff access

- Public visitors can browse catalogues, published sets, live broadcasts, franchise summaries, and the rulebook without signing in.
- Authorized staff identities are `sports@iitmparadox.org` and `auctio-ace@iitmparadox.org`. Client-side visibility checks improve UX; Firestore rules enforce authorization.
- Anonymous writes are intentionally prohibited. Allowing public writes would expose auction state, roster and budget integrity, and catalogue deletion to tampering.

## Collections

| Collection | Access | Purpose |
|---|---|---|
| `players` | Public read; staff write | Player catalogue |
| `coaches` | Denied | Deprecated; coach catalogue is embedded in source |
| `sets` | Public read; staff write | Player and coach auction sets |
| `activeAuctions` | Public read; staff write | Host and broadcast state |
| `squads` | Public read; staff write | Franchise budget and roster summaries |
| `users` | User-scoped | User profile documents; role fields cannot be self-assigned |

## Auction experience

- Player and coach lots use the same live draw, bid, and hammer flow with category-specific metadata.
- Coach records include playing role, eligible seasons, league matches/wins, win rate, titles, runner-up finishes, normalized LPS, CVI, tier, base price, bonus, and multiplier.
- SOLD/UNSOLD states use the broadcast animation.
- Poster/graphic export has been removed. Franchise ledger PDF export remains.

## Repository hygiene

- `node_modules`, `.next`, environment files, and build artifacts are excluded from version control.
- The archive contains the application source, official catalogue/brand assets, event rulebook and CI configuration; generated build caches and dependency directories are excluded.
