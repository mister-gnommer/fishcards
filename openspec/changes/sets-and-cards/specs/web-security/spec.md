# Spec Delta

## ADDED Requirements

### Requirement: Only the app's own scripts run
Every HTML page the app renders, including "not found" pages for unknown paths, SHALL tell the browser to run only scripts that response delivered: each response SHALL carry a fresh unguessable value (nonce) that every allowed script must present, and SHALL forbid inline scripts without it. Outside development it SHALL also forbid `eval`; development MAY allow it for the framework's dev tooling. Pages SHALL keep working under this policy.

#### Scenario: Fresh nonce per response
- **WHEN** a user opens the same page twice
- **THEN** both responses restrict scripts to a nonce, and the two nonces differ

#### Scenario: Unknown path that looks like a file
- **WHEN** a user opens `/en/x.y`, which matches no file
- **THEN** the "not found" page's response restricts scripts to a nonce

#### Scenario: Injected inline script is blocked
- **WHEN** a page contains an inline script without the response's nonce
- **THEN** the browser refuses to run it

#### Scenario: Unknown path with an API or framework prefix
- **WHEN** a user opens an unknown path such as `/apiary`, `/api/no-such-route`, `/trpc/no-such-route`, `/_next/no-such-route` or `/_vercel/no-such-route`
- **THEN** the HTML "not found" response restricts scripts to a nonce
- **AND** existing API and framework routes keep working without locale redirects

#### Scenario: Pages work under the policy
- **WHEN** a user signs in, creates a set, adds a card and signs out
- **THEN** every step works and the browser reports no script blocked by the policy
