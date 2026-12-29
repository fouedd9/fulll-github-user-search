# Requirements Specification

| Property | Value                               |
| -------- | ----------------------------------- |
| Project  | GitHub User Search                  |
| Context  | Fulll Frontend Technical Assessment |
| Author   | Mohamed Foued Saidane               |
| Version  | 1.0.0                               |
| Status   | Approved                            |

## 1. Overview and Scope

### 1.1 Objective

Build a responsive and accessible React application that allows users
to search for GitHub profiles dynamically and manage displayed results
through client-side selection, duplication, and deletion.

The project focuses on functional correctness, code quality,
algorithmic efficiency, asynchronous request handling, and testing.

### 1.2 In Scope

- Automatic GitHub user search.
- Responsive user cards based on the supplied mockup.
- Loading, empty, error, and rate limit states.
- Individual and global card selection.
- Client-side duplication and deletion.
- Edit mode (bonus requirement).
- Automated tests, continuous integration, and documentation.

### 1.3 Out of Scope

- User authentication and account management.
- Backend services and databases.
- Persistent storage of local card modifications.
- Modification of remote GitHub data.
- Pagination and infinite scrolling.
- Advanced search filters.
- Additional features unrelated to the assessment.

## 2. Project Constraints

### 2.1 Assessment Constraints

- Use React with TypeScript and initialize the application with Vite.
- Use the GitHub REST API search endpoint:

  `GET https://api.github.com/search/users?q={USER}`

- Avoid additional application dependencies.
- Testing libraries are permitted.
- Use modern frontend HTTP request mechanisms.
- Respect the supplied visual mockup and responsive requirements.
- Keep duplication and deletion operations entirely client-side.
- Publish the source code to a GitHub repository.
- Document implementation decisions and AI assistance, when applicable.

### 2.2 Engineering Commitments

- React 19 and strict TypeScript.
- Native browser APIs and CSS.
- Incremental development and Conventional Commits.
- Unit, component, and end-to-end testing.
- Automated quality checks through GitHub Actions.
- Deployment on Vercel.
- Human review and verification of AI-assisted contributions.

These commitments complement the official assessment requirements.

## 3. Functional Requirements

All requirements are mandatory unless explicitly identified as
bonus features or additional engineering commitments.

The expected behaviors below also serve as acceptance criteria.

### 3.1 Search and Results

- **FR-001 — GitHub search:** Retrieve users through the GitHub REST API.
- **FR-002 — Automatic search:** Trigger searches without requiring
  an Enter keypress or a submit button.
- **FR-003 — Result cards:** Display responsive cards containing
  each user's avatar, GitHub ID, and login.
- **FR-004 — Profile access:** Provide a link to each GitHub profile.

### 3.2 Search Resilience

- **FR-005 — Empty results:** Display feedback when no users are found.
- **FR-006 — Rate limits:** Detect API rate limits and inform the user.
- **FR-007 — Concurrent searches:** Handle rapid input changes and
  prevent obsolete responses or errors from updating current results.

### 3.3 Card Selection

- **FR-008 — Individual selection:** Select or deselect each card
  independently, including duplicated cards.
- **FR-009 — Global selection:** Select or deselect all displayed cards.
- **FR-010 — Selection count:** Display the number of selected cards
  and update it after every selection or card management operation.

### 3.4 Card Management

- **FR-011 — Duplication:** Create one independent copy per selected
  card, following DEC-003 and DEC-004.
- **FR-012 — Deletion:** Remove selected cards from the displayed results
  and clear their selection references.
- **FR-013 — Search reset:** Reset local modifications and selection
  when the search changes, without modifying remote GitHub data.

### 3.5 Edit Mode

- **FR-014 — Edit mode (Bonus):** Allow users to enable or disable
  card management controls, following DEC-005 and DEC-006.

### 3.6 Additional Search Feedback

- **FR-015 — Loading feedback:** Indicate when a search request
  is in progress.
- **FR-016 — Error feedback:** Display meaningful feedback for network
  failures and unexpected API errors.

FR-015 and FR-016 are additional engineering commitments.

## 4. Non-Functional Requirements

### 4.1 Performance and Scalability

- **NFR-001 — Performance:** Minimize unnecessary HTTP requests,
  avoid requests for empty queries, and keep interactions responsive.
- **NFR-002 — Scalability:** Avoid unnecessary nested iterations
  and use efficient card management algorithms.

Target algorithmic complexity:

| Operation                   | Target complexity |
| --------------------------- | ----------------- |
| Selection membership lookup | O(1) average      |
| Select or deselect all      | O(n) or better    |
| Duplicate selected cards    | O(n + m)          |
| Delete selected cards       | O(n + m)          |

Where n is the displayed card count and m is the selected card count.

Complexity analysis must account for immutable state updates
and the creation of new data structures.

### 4.2 Software Quality

- **NFR-003 — Type safety:** Enable strict TypeScript, avoid `any`,
  define API and application state types, and handle nullable values.
- **NFR-004 — Maintainability:** Use clear naming, focused components,
  separation of concerns, and avoid unnecessary abstractions.

### 4.3 User Experience

- **NFR-005 — Responsive design:** Support mobile, tablet, and desktop
  layouts without unintended horizontal overflow.
- **NFR-006 — Accessibility:** Follow relevant WCAG 2.2 AA practices,
  including semantic HTML, accessible control names, keyboard support,
  visible focus, contrast, image alternatives, and dynamic feedback.

### 4.4 Reliability and Security

- **NFR-007 — Reliability:** Maintain consistent application state,
  handle asynchronous failures, clean up obsolete operations,
  and prevent unhandled promise rejections.
- **NFR-008 — Security:** Use HTTPS, expose no secrets, treat external
  API data as untrusted, validate profile URLs, and avoid unsafe
  HTML injection.

### 4.5 Testing and Dependencies

- **NFR-009 — Testability:** Cover critical business logic, component
  behavior, user journeys, and edge cases through automated tests.
  Mock external API responses for deterministic test execution.
- **NFR-010 — Dependencies:** Prefer native browser APIs and React.
  Introduce no additional application libraries and retain only
  necessary development and testing tools.

### 4.6 Engineering Workflow

- **NFR-011 — Reproducibility:** Commit the lockfile, document the
  Node.js version and project commands, and verify clean installation.
- **NFR-012 — Quality gates:** Require successful linting, type checking,
  automated tests, and production builds through continuous integration.
  Review and verify AI-assisted contributions before integration.

## 5. Approved Decisions

The following decisions clarify behaviors not explicitly defined
by the official assessment.

| ID      | Decision                                            | Rationale                        |
| ------- | --------------------------------------------------- | -------------------------------- |
| DEC-001 | 300 ms search debounce                              | Reduce unnecessary requests      |
| DEC-002 | Reset results on empty input                        | Prevent obsolete results         |
| DEC-003 | Insert copies immediately after their source        | Predictable ordering             |
| DEC-004 | Preserve source selection; copies remain unselected | Controlled duplication           |
| DEC-005 | Enable edit mode initially                          | Make controls available          |
| DEC-006 | Clear selection when exiting edit mode              | Avoid hidden selections          |
| DEC-007 | Retrieve up to 30 users per search                  | Limit initial result scope       |
| DEC-008 | English documentation                               | Consistent technical terminology |
| DEC-009 | English user interface                              | Consistency with the assessment  |

The 30-user limit applies to API results, not to the total number
of displayed cards after duplication.

Approved decisions must remain consistent throughout implementation
and testing. Changes require explicit review and validation.

## 6. Edge Cases

Each scenario defines an expected behavior that must be verified
during implementation and testing.

### 6.1 Search Input and Concurrency

- **EC-001 — Empty input:** Reset results, modifications, and selection.
  Display the initial state without sending a request.
- **EC-002 — Whitespace-only input:** Apply the empty input behavior.
- **EC-003 — No results:** Display an empty-results message,
  clear selection, and disable card management actions.
- **EC-004 — Rapid typing:** Respect the debounce delay and search
  using the latest valid query.
- **EC-005 — Out-of-order responses:** Ignore obsolete results
  and errors, regardless of response completion order.
- **EC-006 — Back-and-forth searches:** Distinguish separate
  executions of the same query. Never restore old modifications.
- **EC-010 — Input cleared during a request:** Invalidate pending
  requests and prevent obsolete results from reappearing.
- **EC-020 — Special characters:** Encode queries correctly and
  handle API validation errors gracefully.

### 6.2 API and Network Failures

- **EC-007 — Rate limit:** Display meaningful feedback and retry
  timing when available. Avoid uncontrolled automatic retries.
- **EC-008 — Network failure:** Exit loading, display an error,
  and allow subsequent searches.
- **EC-009 — Unexpected API response:** Reject invalid data,
  display appropriate feedback, and prevent application crashes.

### 6.3 Selection and Card Management

- **EC-011 — No selection:** Display a zero count and disable
  duplication and deletion.
- **EC-012 — Partial selection:** Display an indeterminate global
  checkbox and allow selection of all remaining cards.
- **EC-013 — No displayed cards:** Keep the global checkbox
  unchecked and disabled, with a zero selection count.
- **EC-014 — Repeated duplication:** Create uniquely identified
  copies immediately after their sources. Preserve source selection.
- **EC-015 — Duplicate independence:** Cards sharing a GitHub user ID
  must remain independently selectable, duplicable, and deletable.
- **EC-016 — Delete all cards:** Clear results and selection,
  display appropriate feedback, and do not restore deleted cards.
- **EC-017 — Search change:** Reset previous results, modifications,
  and selection while preserving the current edit mode preference.

### 6.4 Edit Mode and Application Lifecycle

- **EC-018 — Exit edit mode:** Clear selection, hide management
  controls, and preserve existing local card modifications.
- **EC-019 — Component unmount:** Clean up pending operations
  and prevent obsolete state updates or unhandled rejections.

### 6.5 State Invariants

The following conditions must always remain true:

- Every displayed card has a unique instance identity.
- Multiple cards may share the same GitHub user identity.
- Selected card identities always refer to existing cards.
- The selection count matches the number of selected cards.
- The selection count never exceeds the displayed card count.
- Newly duplicated cards are initially unselected.
- Deleted cards cannot remain selected.
- Local modifications never affect remote GitHub data.
- Only the latest valid search may update search results.
- Disabled edit mode implies an empty selection.
- Empty input cannot display results from an obsolete request.
