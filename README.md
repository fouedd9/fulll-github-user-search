# GitHub User Search

Frontend technical assessment for Fulll — a responsive GitHub user search application built with React 19, TypeScript and Vite.

**Live demo:** [GitHub User Search](https://fulll-github-user-search-black.vercel.app)

## Features

- Live GitHub user search without form submission.
- Responsive card layout using CSS Flexbox.
- Debounced search with request cancellation and race condition protection.
- Loading, empty, network error and API rate limit feedback.
- Individual and bulk card selection.
- Client-side card duplication and deletion.
- Optional edit mode.
- Automatic reset of local modifications when the search changes.
- Keyboard navigation and accessible native controls.

## Technology Stack

| Technology            | Purpose                             |
| --------------------- | ----------------------------------- |
| React 19              | User interface and state management |
| TypeScript            | Static type safety                  |
| Vite                  | Development and production build    |
| CSS Flexbox           | Responsive layout                   |
| Fetch API             | HTTP requests                       |
| Vitest                | Unit testing                        |
| React Testing Library | Component testing                   |
| Playwright            | End-to-end testing                  |
| GitHub Actions        | Continuous integration              |
| Vercel                | Continuous deployment and hosting   |

No additional runtime dependencies beyond React and React DOM.

## Getting Started

### Prerequisites

- Node.js 24.x
- npm

### Installation

```bash
git clone https://github.com/fouedd9/fulll-github-user-search.git
cd fulll-github-user-search
npm ci
npm run dev
```

Open the local URL displayed by Vite.

No API key or environment variables are required.

## Available Scripts

| Command               | Description                        |
| --------------------- | ---------------------------------- |
| `npm run dev`         | Start the development server       |
| `npm run build`       | Create a production build          |
| `npm run preview`     | Preview the production build       |
| `npm run typecheck`   | Validate TypeScript types          |
| `npm run lint`        | Run ESLint                         |
| `npm run test`        | Run unit and component tests       |
| `npm run test:watch`  | Run tests in watch mode            |
| `npm run test:e2e`    | Build and run end-to-end tests     |
| `npm run test:e2e:ui` | Open the Playwright test interface |

Before running Playwright tests for the first time:

```bash
npx playwright install chromium
```

## Architecture

The application follows a lightweight, feature-based architecture.

### Application Architecture Diagram

```mermaid
flowchart TD
    Main["main.tsx"] --> App["App.tsx"]
    App --> Screen

    subgraph Presentation["Presentation Layer"]
        Screen["UserSearch.tsx"]
        Screen --> Input["SearchInput.tsx"]
        Screen --> Toolbar["SearchToolbar.tsx"]
        Screen --> Feedback["SearchFeedback.tsx"]
        Screen --> List["UserList.tsx"]
        List --> Card["UserCard.tsx"]
    end

    subgraph Application["Application Layer"]
        Hook["useUserSearch.ts"]
    end

    subgraph Domain["Domain Layer"]
        Operations["cardOperations.ts"]
    end

    subgraph Infrastructure["API Layer"]
        Client["githubApi.ts"]
    end

    Screen -->|Uses| Hook
    Hook -->|Duplicate and delete| Operations
    Hook -->|Search users| Client
    Client -->|HTTP GET| GitHub["GitHub Search API"]

    classDef presentation fill:#eff6ff,stroke:#2563eb,color:#1e3a8a
    classDef application fill:#f5f3ff,stroke:#7c3aed,color:#4c1d95
    classDef domain fill:#ecfdf5,stroke:#059669,color:#065f46
    classDef infrastructure fill:#fff7ed,stroke:#ea580c,color:#9a3412

    class Screen,Input,Toolbar,Feedback,List,Card presentation
    class Hook application
    class Operations domain
    class Client,GitHub infrastructure

```

### Project Structure

```text
src/
├── features/
│   └── user-search/
│       ├── api/
│       ├── components/
│       ├── hooks/
│       ├── model/
│       ├── UserSearch.tsx
│       └── userSearch.css
├── App.tsx
├── index.css
└── main.tsx

tests/
├── e2e/
└── setup.ts
```

API communication, search orchestration, card operations and presentation are separated into focused modules.

State management relies on native React hooks without introducing external state management libraries.

## Key Technical Decisions

- **Search:** A 300 ms debounce reduces unnecessary API requests.
- **Concurrency:** AbortController and request identifiers prevent outdated responses from overwriting current results.
- **Data validation:** Runtime type guards validate external API responses and URLs.
- **Card identity:** Each card has a unique local identifier, allowing duplicated users to be selected and deleted independently.
- **Performance:** Set-based selection provides constant-time average membership checks. Duplication and deletion use linear traversal.
- **Responsive design:** Flexible card widths preserve readability and the visual proportions of the provided mockup.
- **Simplicity:** Native browser APIs and React features are preferred over additional dependencies and premature abstractions.

## Testing and Quality

| Test suite               | Passing tests |
| ------------------------ | ------------: |
| Unit and component tests |           140 |
| Playwright E2E tests     |            14 |
| **Total**                |       **154** |

Tests cover API validation, rate limits, asynchronous race conditions, card operations, edit mode, responsive layouts and keyboard navigation.

API responses are mocked in automated tests to reduce reliance on external services.

TypeScript validation, ESLint, production builds and automated tests are integrated into GitHub Actions.

## CI/CD

Pull requests targeting `main` must pass automated quality checks before merging.

The protected main branch prevents direct pushes, force pushes and accidental deletion under the configured ruleset.

Vercel automatically deploys changes merged into `main` through its native GitHub integration.

## Known Limitations

- The application uses the unauthenticated GitHub Search API and is subject to its rate limits.
- Search results are limited to the first 30 users.
- Card modifications are local and are not persisted.
- Automated browser testing currently targets Chromium.

These constraints keep the implementation focused on the assessment requirements.

## Documentation

- [Requirements and functional specification](docs/01-requirements.md)
- [Technical architecture](docs/02-architecture.md)

## AI-Assisted Development

ChatGPT was used as a collaborative assistant throughout requirements analysis, architecture discussions, implementation guidance, test design, code review and documentation.

Development was performed incrementally, with manual implementation, review and validation of AI-assisted suggestions. Technical decisions were evaluated against the assessment requirements, maintainability and implementation complexity.

Automated tests, manual browser checks, TypeScript validation, ESLint and production builds were used to verify the implementation.

All implementation choices, architectural decisions, and code changes were reviewed, understood, and validated by me before being committed.

No autonomous coding agent was used.

## Author

Mohamed Foued Saidane
