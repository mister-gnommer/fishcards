# card-sets Specification

## Purpose

Lets a signed-in user organize their flashcards into named sets: see their sets at a glance, create and rename them, and delete one along with its cards.

## Requirements

### Requirement: Sets page lists the user's sets
The sets page SHALL list every set the signed-in user owns, oldest first, with each set's name and its number of cards (hidden cards included). Each set SHALL link to that set's page. With no sets, the page SHALL say so and offer to create one.

#### Scenario: Sets with card counts
- **WHEN** a user who owns "Spanish" (3 cards, 1 of them hidden) and "Chemistry" (0 cards) opens `/en/sets`
- **THEN** both sets are listed with "3 cards" and "0 cards"

#### Scenario: No sets yet
- **WHEN** a user with no sets opens `/en/sets`
- **THEN** the page says there are no sets yet and shows the form for creating one

### Requirement: Creating a set
A user SHALL be able to create a set by giving it a name. The new set SHALL be empty and SHALL appear in the user's list.

#### Scenario: Create a set
- **WHEN** a user creates a set named "Spanish verbs"
- **THEN** "Spanish verbs" appears on the sets page with 0 cards

### Requirement: Set name rules
A set name SHALL be required and SHALL be at most 100 characters, counted after removing surrounding spaces, which are not stored. The server SHALL enforce this whatever the browser sends. A rejected name SHALL leave the data unchanged and show a localized message next to the field.

#### Scenario: Empty name
- **WHEN** a user submits a set name that is empty or only spaces
- **THEN** no set is created and the form says that the name is required

#### Scenario: Name too long
- **WHEN** a request reaches the server with a 101-character set name
- **THEN** no set is created and the form says the name can be at most 100 characters

#### Scenario: Surrounding spaces
- **WHEN** a user creates a set named `  Spanish  `
- **THEN** the set is saved and shown as `Spanish`

### Requirement: Renaming a set
A user SHALL be able to rename a set they own from that set's page, under the same name rules as creating one.

#### Scenario: Rename
- **WHEN** a user renames "Spansh" to "Spanish"
- **THEN** the set's page and the sets page show "Spanish", and its cards are unchanged

### Requirement: Deleting a set deletes its cards
A user SHALL be able to delete a set they own. Before deleting, the system SHALL ask for confirmation and state how many cards will be deleted with it. Confirming SHALL permanently delete the set and all its cards, hidden ones included. Cancelling SHALL change nothing.

#### Scenario: Confirmation shows the card count
- **WHEN** a user chooses to delete a set with 12 cards
- **THEN** a confirmation says that the set and its 12 cards will be deleted

#### Scenario: Confirm
- **WHEN** the user confirms deleting the set
- **THEN** the user lands on the sets page, the set is gone, and its cards can no longer be opened

#### Scenario: Cancel
- **WHEN** the user cancels the confirmation
- **THEN** the set and its cards remain

#### Scenario: Back after deleting a set
- **WHEN** the user confirms deleting a set and returns to its page with the browser's Back button
- **THEN** the "not found" page is shown instead of the cached set and cards

### Requirement: Sets are private to their owner
A user SHALL only see and change their own sets. Opening, renaming or deleting another user's set SHALL behave as if the set doesn't exist, and SHALL NOT reveal whether it does.

#### Scenario: Another user's set page
- **WHEN** a user opens the URL of a set that belongs to another user
- **THEN** the "not found" page is shown

#### Scenario: Another user's set in a request
- **WHEN** a request to rename or delete a set names a set id that belongs to another user
- **THEN** the set is unchanged and the request fails as if the set didn't exist

#### Scenario: Lists are per user
- **WHEN** two users each create sets
- **THEN** each user's sets page lists only their own sets

### Requirement: Account removal removes sets
When a user account is deleted, all of that user's sets and cards SHALL be deleted with it.

#### Scenario: User deleted
- **WHEN** a user account that owns sets with cards is deleted
- **THEN** none of its sets or cards remain stored
