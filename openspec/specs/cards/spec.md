# cards Specification

## Purpose

Lets a signed-in user fill a set with flashcards (a term on one side, a description on the other), keep them up to date, set aside the ones they don't want to study, and remove the ones they no longer need.

## Requirements

### Requirement: Set page lists its cards
A set's page SHALL show the set's name, its number of cards (hidden cards included), and its cards in the order they were created, oldest first, each with its term and description. With no cards, the page SHALL say so. When every card is hidden and hidden cards aren't shown, the page SHALL say that all cards are hidden and offer to show them.

#### Scenario: Cards in creation order
- **WHEN** a user adds "uno", then "dos", then "tres" to a set and opens the set's page
- **THEN** the cards are listed as "uno", "dos", "tres"

#### Scenario: Empty set
- **WHEN** a user opens the page of a set with no cards
- **THEN** the page says the set has no cards yet and shows the form for adding one

#### Scenario: All cards hidden
- **WHEN** a user opens the page of a set whose cards are all hidden
- **THEN** the page says all cards are hidden and offers "show hidden"

### Requirement: Adding a card
A user SHALL be able to add a card to a set they own by giving a term and a description. The new card SHALL belong to that set, SHALL NOT be hidden, and SHALL appear at the end of the set's list.

#### Scenario: Add a card
- **WHEN** a user adds a card with term "gato" and description "cat" to "Spanish"
- **THEN** "gato" appears last in the "Spanish" card list and the set's card count goes up by one

### Requirement: Card field rules
A card's term SHALL be required and at most 200 characters, and its description required and at most 2,000 characters, counted after removing surrounding spaces, which are not stored. The server SHALL enforce this whatever the browser sends. A rejected card SHALL leave the data unchanged and show a localized message next to each invalid field.

#### Scenario: Missing description
- **WHEN** a user submits a card with a term and an empty description
- **THEN** no card is saved and the form says that the description is required

#### Scenario: Term too long
- **WHEN** a request reaches the server with a 201-character term
- **THEN** no card is saved and the form says the term can be at most 200 characters

#### Scenario: Limits count characters, not bytes
- **WHEN** a user saves a description of exactly 2,000 characters that include Polish letters and emoji
- **THEN** the card is saved

### Requirement: Editing a card
A user SHALL be able to change the term and description of a card they own, under the same field rules as adding one. Editing SHALL NOT change the card's set, its position in the list, or whether it is hidden.

#### Scenario: Edit
- **WHEN** a user changes a card's description from "cat" to "cat (animal)"
- **THEN** the set's page shows the new description in the same position

### Requirement: Hiding and unhiding a card
A user SHALL be able to hide a card they own and to unhide it. Hiding SHALL keep the card and its content. The set's page SHALL leave hidden cards out by default and SHALL offer a "show hidden" toggle that lists them in place, visibly dimmed and marked "hidden", each with an action to unhide it.

#### Scenario: Hide
- **WHEN** a user hides a card
- **THEN** the card disappears from the set's default list and the set's card count is unchanged

#### Scenario: Show hidden
- **WHEN** the user turns on "show hidden"
- **THEN** the hidden card is listed in its creation-order position, dimmed and marked "hidden"

#### Scenario: Unhide
- **WHEN** the user unhides that card
- **THEN** the card is listed normally in the default list again

### Requirement: Deleting a card
A user SHALL be able to delete a card they own after confirming. Confirming SHALL permanently delete the card. Cancelling SHALL change nothing.

#### Scenario: Confirm
- **WHEN** a user deletes a card and confirms
- **THEN** the card is gone from the set's list and the set's card count goes down by one

#### Scenario: Cancel
- **WHEN** a user starts deleting a card and cancels
- **THEN** the card remains

### Requirement: Card content is rendered as Markdown
A card's term and description SHALL be shown as Markdown (for example bold, italics, lists and code). Raw HTML in the content SHALL be shown as text, not interpreted. Images SHALL NOT be loaded or shown. Links SHALL only be clickable when they use `http`, `https` or `mailto`, or a relative address on this site. Any other link SHALL be shown as text without a link target.

#### Scenario: Formatting
- **WHEN** a card's description is `**ser** – to be` followed by a two-item list
- **THEN** "ser" is shown in bold and the two items as a list

#### Scenario: HTML is not interpreted
- **WHEN** a card's term is `<script>alert(1)</script><b>x</b>`
- **THEN** no script runs and no HTML element is created from it

#### Scenario: Images are not shown
- **WHEN** a card's description contains `![x](https://example.com/x.png)`
- **THEN** no image element is created and the browser makes no request to `example.com`

#### Scenario: Unsafe link
- **WHEN** a card's description contains `[click](javascript:alert(1))`
- **THEN** "click" is shown without a link target, so clicking it does nothing

### Requirement: Cards are private to their owner
A user SHALL only see and change cards in their own sets. Opening, editing, hiding, unhiding or deleting another user's card, or adding a card to another user's set, SHALL behave as if the card or set doesn't exist and SHALL change nothing.

#### Scenario: Another user's card
- **WHEN** a request to edit, hide, unhide or delete a card names a card id that belongs to another user
- **THEN** the card is unchanged and the request fails as if the card didn't exist

#### Scenario: Adding to another user's set
- **WHEN** a request to add a card names a set id that belongs to another user
- **THEN** no card is created and the request fails as if the set didn't exist

#### Scenario: Another user's card edit page
- **WHEN** a user opens the edit URL of a card that belongs to another user
- **THEN** the "not found" page is shown
