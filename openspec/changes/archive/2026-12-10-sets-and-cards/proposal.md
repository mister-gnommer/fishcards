# Proposal

## Why

Signed-in users land on an empty "Your sets" placeholder: there's nothing to learn from yet. This change adds the content itself: sets, and cards inside them. That's the third of four MVP changes (`docs/grilling-ledger.md` Q29), and `learning-session` builds on it. The planning interview already settled how sets and cards work: Q4, Q5, Q11, Q12, Q25, Q27, Q28 and Q31.

Cards are the first user-written content the app renders. The `bootstrap` design deferred a nonce-based Content Security Policy until that happened, and the owner chose to add it now.

## What Changes

- **Sets:** the sets page lists the user's sets with their card counts. Users can create a set, rename it, and delete it. Deleting a set also deletes its cards, after a confirmation that shows how many cards will go.
- **Cards:** a set's page lists its cards in creation order. Users can add a card (term and description), edit it, hide or unhide it, and delete it after a confirmation. Each card belongs to exactly one set.
- **Hidden cards:** hidden cards are left out of the list by default. A "show hidden" toggle shows them dimmed with a "hidden" badge, and you can unhide them there.
- **Markdown:** a card's term and description are Markdown, rendered without raw HTML and without images.
- **Limits:** the server enforces term ≤ 200 characters, description ≤ 2,000 and set name ≤ 100. Every field is required, and surrounding spaces don't count.
- **Privacy:** every set and card is private to its owner. Another user's set or card behaves as if it doesn't exist.
- **Nonce-based CSP:** scripts on every page must carry a per-request nonce. This replaces the current `'unsafe-inline'` scripts.
- Two new tables (`card_set` and `card`) and their migration. Deleting a user deletes their sets and cards.

**Out of scope:** moving a card to another set, reordering cards by hand, searching or filtering cards, pagination, a Markdown preview while editing, GitHub-flavored Markdown (tables, strikethrough), images in cards, sharing sets, per-user limits on how many sets or cards someone can have, the learning session and its saved preferences (`learning-session`), the review log (`learning-session`), stats, AI, import/export, the demo, the final look ([#6](https://github.com/mister-gnommer/fishcards/issues/6) dark mode included), the generic sign-in error ([#4](https://github.com/mister-gnommer/fishcards/issues/4)), and the allowlist in D1 ([#1](https://github.com/mister-gnommer/fishcards/issues/1), [#5](https://github.com/mister-gnommer/fishcards/issues/5)).

## Capabilities

### New Capabilities

- `card-sets`: a user's sets: listing them with card counts, creating, renaming and deleting (cards included), and keeping them private.
- `cards`: the cards in a set: adding, editing, hiding and unhiding, deleting, Markdown rendering, field limits, and keeping them private.

### Modified Capabilities

- `web-security`: adds a requirement that pages run only scripts the app itself delivered with that response (nonce-based CSP).

## Impact

- **New code:** a Drizzle schema for `card_set` and `card` in `src/db/`, the second migration in `drizzle/`, a data-access module that scopes every query to the signed-in user, server actions, the set and card pages under `src/app/[locale]/sets/`, a Markdown component, shadcn/ui form and dialog components, and unit and e2e tests.
- **Changed code:** `src/proxy.ts` generates the CSP nonce for every request reaching Next.js, including dotted paths and API/framework HTML fallbacks, while locale routing only applies to page paths. `next.config.ts` drops its static CSP, and `src/app/[locale]/sets/page.tsx` replaces the placeholder. Deleting a set invalidates cached pages before redirecting.
- **New dependency (exact version):** `react-markdown` (10.1.0 at planning time). Other shadcn/ui components may bring in their own pinned dependencies.
- **Cloudflare:** CI applies one new migration to `fishcards-db` on merge. No new secrets.
- **Tests:** `.dev.vars.example` allowlists one e2e email per test file, plus an "other" user for the privacy tests. Tests use one worker to avoid local D1 contention, and signing in resets that user's data.
