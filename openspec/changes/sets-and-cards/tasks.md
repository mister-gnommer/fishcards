# Tasks

## 1. Nonce-based CSP

- [x] 1.1 Spike under `preview`: in `src/proxy.ts`, generate a nonce, pass the policy to next-intl through `new NextRequest(request, { headers })`, and set it on the response; verify that `/en` responds with a nonce policy, its `<script>` tags carry the same nonce, a second load gets a different one, and sign-in buttons still work (page hydrated). If it fails, try the `NextResponse.next({ request: { headers } })` fallback from design (carrying over next-intl's response headers); if that fails too, stop and bring the options to the owner
- [x] 1.2 Finish the proxy (full policy from design, `'unsafe-eval'` only in development, header on redirects too, matcher widened to paths with a dot, which skip next-intl and get only the policy), drop the CSP entry from `next.config.ts`, and extend `e2e/security-headers.spec.ts`: nonce in the header and on scripts, `/en/x.y` gets a nonce policy, different nonces across two loads, an inline script added to the page without the nonce doesn't run, no `securitypolicyviolation` on the landing page; verify `npm run lint`, `npm run typecheck` and the full e2e suite pass

## 2. Schema and data access

- [x] 2.1 Add `src/db/cards-schema.ts` (`card_set`, `card`, cascades, indexes and `updated_at` `$onUpdate` from design), re-export it from `src/db/schema.ts`, and run `npm run db:generate`; verify `drizzle/` gains one migration creating both tables with `ON DELETE CASCADE` and `npm run db:migrate:local` applies it
- [x] 2.2 Add `src/data/validation.ts` (`parseSetName`, `parseCard`) with Vitest tests: required, trimming, exact limits (100/200/2,000), one over, and limits counted in code points with Polish letters and emoji; verify `npm test` passes
- [x] 2.3 Add the data-access functions in `src/data/` (list sets with card counts, get set, create/rename/delete set, list cards with or without hidden, get card in set, add/edit/hide/unhide/delete card), each taking `userId` first and filtering by it as in design, adding a card as one `INSERT ... SELECT` scoped to the user's set, returning "not found" when no row changed; verify `npm run typecheck` passes and review that no exported function queries without the user filter
- [x] 2.4 Add `requireSessionUser()` to `src/auth/session.ts` (user or redirect to the landing page in the current locale); verify typecheck passes and the existing auth e2e tests still pass

## 3. Sets

- [x] 3.1 Add shadcn/ui `Input`, `Label` and `AlertDialog` (exact versions for any dependency they bring); verify `npm run lint` and `npm run typecheck` pass
- [x] 3.2 Replace the sets placeholder: list with pluralized card counts and set links, empty state, create-set form with `useActionState` and localized field errors (en and pl); verify `npm test` (parity) passes
- [x] 3.3 Add `/[locale]/sets/[setId]` with the set name and card count, rename form (set id as a hidden input), and delete button with an `AlertDialog` that states the card count; actions `redirect()` or `refresh()` as in design and call `notFound()` for a foreign or unknown id; verify under `preview` that renaming and deleting work
- [x] 3.4 Allowlist one e2e user per spec file (`ALLOWED_EMAILS=e2e@example.com,e2e-sets@example.com,e2e-sets-other@example.com,e2e-cards@example.com,e2e-cards-other@example.com,e2e-csp@example.com` in `.dev.vars.example`; the owner updates their local `.dev.vars`) and add `e2e/sets.spec.ts`, signing in only with the `e2e-sets` emails: empty state, create (with trimming), oldest first, empty and 101-character names rejected, rename, delete confirmation shows the count, cancel keeps the set, confirm removes it, lists are per user, another user's set URL is "not found", rename and delete posted with another user's set id change nothing, and deleting a user (e2e support helper) leaves no `card_set` or `card` rows; verify the e2e suite passes

## 4. Cards

- [x] 4.1 Add shadcn/ui `Textarea`, install `react-markdown` (exact version), and add the `CardMarkdown` server component (no raw HTML, no images, custom `urlTransform` from design: `http`, `https`, `mailto` and relative only, `undefined` otherwise); verify `npm run typecheck` passes
- [x] 4.2 On the set page, add the add-card form and the card count, the card list in creation order with Markdown, clamped descriptions, the `?hidden=1` "show hidden" link, the "all cards hidden" message, dimmed "hidden" badge, and per-card hide/unhide forms and delete with `AlertDialog` (card id as a hidden input); add en/pl texts; verify `npm test` (parity) passes
- [x] 4.3 Add the edit page `/[locale]/sets/[setId]/cards/[cardId]` with the edit form, redirecting back to the set after saving and "not found" unless the card is the user's and in that set; verify under `preview` that editing keeps the card's position and hidden state
- [x] 4.4 Add `e2e/cards.spec.ts`, signing in only with the `e2e-cards` emails: add (appears last, count goes up), empty description and 201-character term rejected, edit, hide then show hidden then unhide, delete with cancel and confirm, deleting a set removes its cards (their edit URLs are "not found"), Markdown bold and list, DOM checks that a `<script>`/`<b>` term creates no `script` or `b` element and shows as text, an image creates no `img`, and a `javascript:` link has no `href`, adding a card to another user's set changes nothing, another user's card URL is "not found", and a hide action posted with another user's card id changes nothing; verify the e2e suite passes

## 5. Integration

- [x] 5.1 Add the CSP flow test from the `web-security` spec, signed in as `e2e-csp@example.com`: sign in, create a set, add a card, sign out, with no `securitypolicyviolation` events and no console CSP errors; verify `npm run lint`, `npm run typecheck`, `npm test` and `npm run test:e2e` all pass
- [x] 5.2 Update the README's dev notes: the MVP progress (`sets-and-cards` done) and a line that pages use a nonce-based CSP set in `src/proxy.ts`; verify both statements match the code

## 6. Review fixes

- [x] 6.1 Apply nonce CSP to every request reaching Next.js, keeping API/framework and dotted paths out of locale routing; cover HTML fallbacks such as `/apiary` and `/api/no-such-route`, and verify auth API requests still work under `preview`
- [x] 6.2 Invalidate the client router's dynamic cache before redirecting after set deletion; extend the deletion e2e test so Back shows not found, then verify lint, typecheck, unit tests, the full e2e suite and OpenSpec validation pass

## Workflow follow-up

- Run `/opsx:verify` and a code review before marking the PR ready. The owner reviews `src/data/`, `src/proxy.ts` and the `requireSessionUser()` addition personally.
- After merge and deploy: create a set, add a Markdown card, delete the set, and check the live response's CSP header carries a nonce.
- Archive the change as the last commit of the PR, after CI is green and verify is clean.
