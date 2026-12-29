# Technical Architecture

| Property | Value                               |
| -------- | ----------------------------------- |
| Project  | GitHub User Search                  |
| Context  | Fulll Frontend Technical Assessment |
| Author   | Mohamed Foued Saidane               |
| Version  | 1.0.0                               |
| Status   | Approved                            |

## 1. Application Architecture

The application follows a lightweight feature-based architecture
with a clear separation of concerns.

### Architectural Responsibilities

- **Presentation:** UI components and user interactions.
- **Application logic:** Search orchestration and state management.
- **Domain logic:** Typed models and pure card management functions.
- **API module:** HTTP communication, response validation, and errors.

Business logic remains independent of UI components and external
services wherever practical, enabling isolated unit testing.

### Design Principles

- KISS: Prefer simple and understandable solutions.
- DRY: Avoid unnecessary duplication.
- YAGNI: Avoid speculative features and abstractions.
- Separation of concerns: Keep responsibilities focused.
- Prefer native React and browser capabilities.
- Prefer small, focused, and composable React components.
- Use mobile-first CSS with Flexbox for responsive layouts.
- Introduce performance optimizations only when justified.

The architecture intentionally avoids additional state management
libraries, HTTP clients, routing libraries, and unnecessary
architectural layers.

## 2. Project Structure

The codebase is organized around the user-search feature.

```text
src/
  features/
    user-search/
      api/
      components/
      hooks/
      model/
      UserSearch.tsx
      userSearch.css
  App.tsx
  main.tsx
  index.css
tests/
  setup.ts
  e2e/
```

- `api/`: GitHub API communication and response validation.
- `components/`: Presentation and user interactions.
- `hooks/`: Search orchestration and asynchronous behavior.
- `model/`: Domain types and pure card management logic.
- `UserSearch.tsx`: Feature composition.

Unit and component tests are colocated with their source files.
End-to-end tests are located in `tests/e2e/`.

Components use PascalCase, hooks use the `use` prefix,
and feature directories use kebab-case.

Files and directories are introduced only when needed.
Shared abstractions are extracted only when justified.

## 3. Domain Model and Type Safety

The application uses strict TypeScript and explicitly models
external API data, card instances, search states, and errors.

### GitHub User Model

The API model contains only the required fields:
`id`, `login`, `avatar_url`, and `html_url`.

External API responses are validated at runtime before use.

### Card Identity

Each displayed card contains:

- `instanceId`: unique local card identifier.
- `user`: associated GitHub user data.

GitHub user IDs identify remote users, while instance IDs
identify independently manageable cards.

Instance IDs are generated using `crypto.randomUUID()`.
React keys and selection operations use instance IDs.

### Search State

Search states are modeled using a discriminated union:

- `idle`
- `debouncing`
- `loading`
- `success`
- `empty`
- `error`

Search status is distinct from locally modified card results.

### Error Model

Typed errors distinguish rate limits, network failures,
HTTP errors, and invalid API responses.

Rate limit errors may include a retry timestamp in milliseconds.
Intentional request cancellation does not produce user-facing errors.

This model supports exhaustive state handling and prevents
ambiguous combinations of loading and error flags.

## 4. State Management

The application uses native React state management without
external libraries or global stores.

The main state consists of:

- Search query.
- Displayed card instances.
- Selected card instance IDs.
- Search status.
- Edit mode status.

A dedicated `useUserSearch` hook encapsulates asynchronous
search behavior and result management.

Selection uses a `Set<string>` for efficient membership checks.
State updates remain immutable.

Derived values, including selection count and select-all status,
are calculated from existing state rather than stored separately.

Presentation components receive data and callbacks through props.
Card and selection updates remain synchronized.
New searches reset cards and selection while preserving edit mode.

Memoization and additional state abstractions are introduced
only when justified by actual complexity or performance needs.

## 5. API Communication and Concurrency

The application communicates with the public GitHub REST API
using the native Fetch API and URLSearchParams.

Search requests are debounced by 300 ms.
Empty or whitespace-only queries do not trigger requests.

Concurrency is managed through:

- AbortController to cancel obsolete requests.
- Request identifiers to ignore stale responses and errors.

Previous searches are invalidated immediately when the input
changes, including during the debounce period.

Pending timers and requests are cleaned up when necessary,
including when the component unmounts.

The API module validates responses and handles HTTP errors,
network failures, and GitHub rate limits.

Rate limit detection considers HTTP status codes and available
response headers or error messages.

Intentional cancellations are ignored.
No automatic retries or client-side authentication tokens
are introduced.

## 6. Algorithmic Complexity

Displayed cards are stored in an ordered array.
Selected instance IDs are stored in a Set.

Card operations use native JavaScript methods and immutable updates.

| Operation                | Time Complexity |
| ------------------------ | --------------- |
| Selection membership     | O(1) average    |
| Selection count          | O(1)            |
| Toggle selection         | O(m)            |
| Select all               | O(n)            |
| Deselect all             | O(1)            |
| Duplicate selected cards | O(n + m)        |
| Delete selected cards    | O(n) average    |

Where n is the number of displayed cards and m is the number
of selected cards.

Each duplicate is inserted immediately after its source card
with a unique instance ID.
Original selections are preserved, and new copies remain unselected.

Deletion removes selected cards and clears the selection.

Operations avoid unnecessary nested iterations and remain
independent of network requests.

## 7. Component Architecture

The interface is composed of small, focused React components.

| Component      | Responsibility                            |
| -------------- | ----------------------------------------- |
| App            | Application entry point                   |
| UserSearch     | Feature composition and orchestration     |
| SearchInput    | Controlled search input                   |
| SearchToolbar  | Edit mode, selection, and card actions    |
| SearchFeedback | Search status and user feedback           |
| UserList       | Responsive card list                      |
| UserCard       | User information and individual selection |

Components follow unidirectional data flow using typed props
and callbacks.

Presentation components remain independent of API communication
and card management algorithms.

Styling uses native CSS, Flexbox, and a mobile-first approach.
Global styles and feature-specific styles remain separated.

Semantic HTML, accessible controls, and visible keyboard focus
are prioritized.

Components and styles are extracted only when justified.

## 8. Testing Strategy

The application uses three complementary testing levels:

- Unit tests with Vitest for domain logic and API handling.
- Component tests with React Testing Library for user interactions.
- End-to-end tests with Playwright for critical user journeys.

Testing prioritizes functional requirements and documented edge cases,
including concurrency, rate limits, card operations, and edit mode.

Automated tests use mocked API responses to remain deterministic
and independent of GitHub availability and rate limits.

Tests focus on observable behavior rather than implementation details.

Continuous integration verify linting, type safety,
unit and component tests, the production build, and E2E tests.

Test coverage is used to identify gaps rather than pursue
an arbitrary coverage percentage.
