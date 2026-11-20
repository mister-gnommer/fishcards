# Design

## Context

What `auth` left behind: `getSessionUser()` (`src/auth/session.ts`) returns the signed-in, still-allowlisted user or `null`; `getDb()` gives a per-request Drizzle client over D1; `src/db/schema.ts` re-exports Better Auth's tables; `src/app/[locale]/sets/page.tsx` is a protected placeholder; `src/proxy.ts` is just next-intl's middleware; `next.config.ts` sends a static CSP with `script-src 'self' 'unsafe-inline'`. Only `Button` exists from shadcn/ui (base-ui flavor, `base-nova` style). Every page already renders dynamically, because the layout's header reads the session.

The behavior is in `specs/card-sets`, `specs/cards` and `specs/web-security`. The decisions behind it are in `docs/grilling-ledger.md` (Q4, Q5, Q11, Q12, Q25, Q27, Q28, Q31).

## Goals / Non-Goals

**Goals:**
- Every ownership check lives in one small data-access module, so the owner can review the privacy rules in one place.
- Mutations keep working without client JavaScript where that comes free (plain forms posting to server actions). Only the confirmation dialogs need JS.
- `learning-session` can add its review log with an `ON DELETE CASCADE` reference to `card` and needs no other schema change here.

**Non-Goals:**
- No optimistic UI: each mutation waits for the server and then re-renders.
- No client-side length checks (see Validation). The server is the only authority.
- No nonce on styles (see CSP).

## Decisions

### Schema: `card_set` and `card`, cascades in the database
`src/db/cards-schema.ts`, re-exported from `src/db/schema.ts`:
- `card_set`: `id` (text, `crypto.randomUUID()`), `user_id` → `user.id` `ON DELETE CASCADE`, `name`, `created_at`, `updated_at` (timestamp ms, like Better Auth's tables). Index on `(user_id, created_at)`, which serves the oldest-first list. `set` alone would be a confusing name next to SQL's `SET`.
- `card`: `id`, `set_id` → `card_set.id` `ON DELETE CASCADE`, `term`, `description`, `hidden` (boolean, default false), `created_at`, `updated_at`. Index on `(set_id, created_at)`, which serves both listing and counting.
- `updated_at` uses Drizzle's `$onUpdate`, so every update sets it without each query having to remember.
- D1 enforces foreign keys by default, so deleting a set deletes its cards in one statement, and deleting a user deletes everything. That's important because D1 has no interactive transactions.
- **Alternative:** a `user_id` column on `card` too. It would make card queries a single-table `WHERE`, but it duplicates the owner and two columns could disagree. Ownership goes through the set instead (see Data access).
- Set names aren't unique. Duplicates are the user's choice, and uniqueness would add an error path for no MVP need.
- `npm run db:generate` writes the second migration. CI applies it on merge.

### Data access: one module, every function takes `userId`
`src/data/` holds every query for sets and cards. Each exported function takes the user id as its first argument and includes it in the SQL:
- Set operations filter on `card_set.user_id = userId`.
- Card operations filter on `card.set_id IN (SELECT id FROM card_set WHERE user_id = userId)`, so a card id from another user matches no rows.
- Updates and deletes report whether a row changed (`meta.changes` from D1). Zero means "not found", whether the row doesn't exist or belongs to someone else. That's what the specs ask for.
- Adding a card is one `INSERT INTO card ... SELECT ... FROM card_set WHERE id = setId AND user_id = userId` (Drizzle's `insert().select()`). Zero rows inserted means "not found". It's atomic, so a set deleted in between needs no special case, and no D1 error strings need parsing.
- Card lists are ordered by `created_at, id`. Two cards created in the same millisecond get an arbitrary but stable order.
- Set lists come with card counts from one `LEFT JOIN ... GROUP BY` query.
- **Alternative:** checking ownership in each server action. That spreads the privacy rule across many files. Keeping it in the queries means an action can't forget it.

### Server actions for mutations, `requireSessionUser()` for auth
- `src/auth/session.ts` gains `requireSessionUser()`: it returns `getSessionUser()`'s user or redirects to the landing page in the current locale. Pages and actions call it first. It's the only auth change, a few lines next to the existing helper.
- Actions live next to their pages (`actions.ts`, `"use server"`). Each one calls `requireSessionUser()`, reads `FormData`, validates, calls the data module, then either `redirect()`s (after creating or deleting a set, and after editing a card, back to its set) or calls `refresh()` from `next/cache` (Next 16) to re-render the current page.
- Set deletion calls `refresh()` before redirecting to invalidate cached dynamic pages, so Back cannot restore the deleted set and its cards. Card editing revalidates its set's page before redirecting so cached hidden-card views update too.
- Ids travel as hidden form inputs, not through `action.bind(null, id)`. Next encrypts bound arguments, so e2e tests couldn't post another user's id, and the user filter is the protection either way.
- Ids from forms are untrusted input. The data module's user filter is what protects them, and an action that gets "not found" calls `notFound()`.
- Next.js already rejects server action requests whose `Origin` doesn't match the host, which is the CSRF protection here. Nothing extra.
- **Alternative:** route handlers plus `fetch` from client components. That means more code, and forms stop working without JS.

### Validation: one pure module
`src/data/validation.ts` exports `parseSetName(raw)` and `parseCard(rawTerm, rawDescription)`. They trim, require non-empty values, and check limits in Unicode code points (`[...value].length`), so Polish letters and emoji each count as one character (spec: "Limits count characters, not bytes"). They return either clean values or per-field error keys, and the forms translate those keys with next-intl.
- No `maxLength` attributes on inputs: browsers count UTF-16 units, so an emoji counts as two and would block valid input. Inputs get `required` only.
- Forms use React's `useActionState`. A failed submit returns the errors and the submitted values, so the form shows them without losing what the user typed.
- **Alternative:** Zod. That's a new direct dependency for three fields. Plain functions are shorter and easy to unit-test.

### Pages and routes
- `/[locale]/sets`: the list with card counts (pluralized through next-intl's ICU messages), the create-set form, and the empty state.
- `/[locale]/sets/[setId]`: set name and card count (hidden cards included) with a rename form, a delete-set button, the add-card form, and the card list. `?hidden=1` turns on "show hidden". The toggle is a link, so it works server-side and survives a reload. Each card has edit, hide or unhide (a one-button form), and delete. When every card is hidden and "show hidden" is off, the list says so and links to show them.
- `/[locale]/sets/[setId]/cards/[cardId]`: the edit form. It's "not found" unless the card is in that set and the set is the user's.
- Unknown or foreign ids call `notFound()`, which renders the existing localized not-found page.
- shadcn/ui adds `Input`, `Textarea`, `Label` and `AlertDialog`. Both confirmations use `AlertDialog`. The delete-set dialog gets the card count from the server-rendered page, so it's the number the user sees.
- All new texts go into `messages/en.json` and `messages/pl.json`. The parity test covers them.
- **Alternative:** editing cards inline in the list. That puts more client state on a long list, and a separate page is simpler on mobile.

### Markdown rendering
A server component `CardMarkdown` renders with `react-markdown` (exact version), with no plugins:
- Raw HTML is off by default, so it shows as text.
- `disallowedElements: ["img"]`: images aren't rendered, so nothing gets requested.
- A custom `urlTransform` keeps `http`, `https`, `mailto` and relative URLs (which can only point at this site) and returns `undefined` for everything else, so such a link renders without an `href`. The default isn't enough: it returns `''` for unsafe URLs, React still renders `href=""` (a clickable reload), and it also allows `irc`, `ircs` and `xmpp`.
- Links open in the same tab, so no `target` or `rel`. `Referrer-Policy` already limits what other sites see.
- The card list clamps long descriptions with CSS (`line-clamp`). The full text is on the edit page.
- No GitHub-flavored Markdown (no `remark-gfm`): Q5 asked for bold, lists and code, which CommonMark covers.

### Nonce-based CSP in `proxy.ts`
`src/proxy.ts` wraps next-intl's middleware:
1. Make a nonce: 16 random bytes from `crypto.getRandomValues`, base64-encoded.
2. Build the policy: `script-src 'self' 'nonce-<n>' 'strict-dynamic'` (plus `'unsafe-eval'` only in development), and keep the rest of today's policy: `default-src 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' blob: data:`, `font-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`.
3. Pass the policy to next-intl in the request headers: build `new NextRequest(request, { headers })` with `Content-Security-Policy` set. next-intl copies the request headers into its `NextResponse.next`/`rewrite` (`request: { headers }`), so Next.js sees the nonce while rendering and adds it to its own scripts.
4. Set the same header on whatever response next-intl returns, redirects included.

`next.config.ts` drops its CSP entry and keeps the other headers. Keeping it wouldn't break anything (the browser enforces each policy separately, and the static one allows everything the nonce one does), but it would be a second source of truth that adds no protection.
- **Why styles keep `'unsafe-inline'`:** a nonce in `style-src` makes browsers ignore `'unsafe-inline'`, which blocks the `style` attributes that server-rendered components emit. The threat this policy addresses is script injection, and style injection without scripts is low-risk here.
- **Scope:** the matcher covers every request reaching Next.js, so unknown API/framework paths and prefix lookalikes cannot lose CSP on their HTML fallbacks. Only locale routing is skipped for dotted paths and the exact `/api`, `/trpc`, `/_next` and `/_vercel` namespaces (including descendants); those use `NextResponse.next({ request: { headers } })` with the policy. `/apiary` still gets normal locale routing. Cloudflare serves real static assets before the Worker; API and other non-HTML responses may also carry CSP.
- **Alternative:** keep the static CSP. Rejected by the owner: defense in depth now that user content is rendered.

### Tests
- **Vitest:** `parseSetName` and `parseCard`: required fields, surrounding spaces, exact limits, and limits with multi-byte characters.
- **e2e** (`e2e/sets.spec.ts`, `e2e/cards.spec.ts`), signed in through the existing `signIn()` helper. Each spec file uses its own allowlisted emails (`e2e-sets@`, `e2e-sets-other@`, `e2e-cards@`, `e2e-cards-other@`, `e2e-csp@example.com`; `auth.spec` keeps `e2e@`). Playwright uses one worker because concurrent Miniflare instances sharing the local D1 file caused database locks and failed reads. `signIn()` starts by deleting the user, which now cascades to their sets and cards.
  - Create, rename and delete a set; sets are listed oldest first. The delete confirmation shows the card count, deleting removes the set and its cards, Back shows not found after deletion, and cancelling keeps them.
  - Add, edit and delete a card, with validation messages for an empty field and an over-long field. The over-long one is submitted with the input's value set directly, since no `maxLength` stops it.
  - Hide a card, find it with "show hidden", and unhide it.
  - Markdown: bold and a list render. For the `<script>`/`<b>` term, the image and the `javascript:` link the test asserts on the DOM: no `script`, `b` or `img` element inside the card, the raw text visible, the link without `href`. Network or execution checks alone would pass even with a wrong Markdown config, because the CSP blocks those too.
  - Privacy: a second allowlisted user gets "not found" on the first user's set and card URLs, and posting the rename, delete-set, add-card, hide and delete-card forms with another user's id (hidden input changed in the page) changes nothing.
  - Account removal: an e2e support helper deletes a user who owns a set with cards and checks that no `card_set` or `card` rows remain.
  - CSP: two loads of `/en` carry different nonces in the header, the page's `<script>` tags carry the nonce, `/en/x.y` and API/framework HTML fallbacks carry a nonce policy, auth API requests avoid locale redirects, and the full flow logs no `securitypolicyviolation`.
- `.dev.vars.example` sets `ALLOWED_EMAILS` to all six e2e emails. CI copies it as-is, apart from the secret.
- `e2e/security-headers.spec.ts` keeps its checks. They now cover the proxy's header instead of the config's.

## Risks / Trade-offs

- [The nonce might not reach Next.js's renderer through next-intl and OpenNext on Workers] → Task 1 is a spike under `preview`: check that rendered `<script>` tags carry the response's nonce and that the page hydrates. If it fails, Next's documented pattern (`NextResponse.next({ request: { headers } })` around next-intl's result) is the fallback; it has to carry over next-intl's response headers (locale rewrite, `Set-Cookie`, `Link`). If neither works, implementation pauses and the owner decides.
- [A real static file reaches the proxy after all (assets config changes)] → It only gains a CSP header, which browsers ignore for non-HTML responses.
- [A component injects inline scripts without the nonce (for example a theme script)] → The no-violation e2e flow catches it. Today none do.
- [Long sets render every card on one page] → Accepted for the MVP: personal sets are small and there's no pagination. Revisit if a set reaches hundreds of cards.
- [`refresh()` is new in Next 16 and runs on OpenNext] → e2e covers every mutation path, and `revalidatePath` on the page is the fallback.
- [Code points aren't graphemes: a family emoji counts as several characters] → Accepted. It only matters at the limit, and the limits are generous.

## Migration Plan

1. Merge: CI applies the `card_set`/`card` migration to `fishcards-db`, then deploys. The tables are new, so existing data isn't touched.
2. Owner, after deploy: create a set, add a card with Markdown, delete the set, and check the response's CSP header carries a nonce.

**Rollback:** `wrangler rollback` restores the previous Worker. The new tables are ignored by the old version and can stay. The static CSP comes back with the old `next.config.ts`.
