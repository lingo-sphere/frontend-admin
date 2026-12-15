# LingoSphere Administration Portal

The administration portal is the staff-facing React application for operating LingoSphere. It provides learner/account administration, role and permission management, course and exercise authoring, assessment and teacher-review workflows, vocabulary administration, community moderation, notifications, subscription configuration, and operational analytics. It communicates with the same backend gateway used by the learner web and mobile applications; it does not connect directly to MongoDB or cloud-provider management APIs.

## Table of contents

- [Technology stack](#technology-stack)
- [Application architecture](#application-architecture)
- [Administrative modules and routes](#administrative-modules-and-routes)
- [Access control](#access-control)
- [Authentication and API integration](#authentication-and-api-integration)
- [Authoring and review workflows](#authoring-and-review-workflows)
- [Interface, state and localization](#interface-state-and-localization)
- [Installation and configuration](#installation-and-configuration)
- [Commands and production build](#commands-and-production-build)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Integration and development guidelines](#integration-and-development-guidelines)
- [License and verification limits](#license-and-verification-limits)

## Technology stack

Declared versions are taken from [package.json](package.json); [package-lock.json](package-lock.json) records resolved dependencies.

| Area | Technology | Declared version | Use |
| --- | --- | --- | --- |
| Rendering | React / React DOM | 19.2.8 | Client-rendered administration SPA |
| Language | TypeScript | 6.0.2 | Application types and build-time checking |
| Development/build | Vite / React plugin | 8.2.0 / 6.0.5 | Dev server, transforms and production bundling |
| Routing | React Router DOM | 7.18.2 | BrowserRouter and location-driven page selection |
| Styling | Tailwind CSS / Vite plugin | 4.3.3 | Utility styling and theme tokens |
| UI | Ant Design | 6.6.3 | Tables, forms, dialogs and controls with localized theme configuration |
| Server state | TanStack React Query | 5.102.8 | Query caching, mutation lifecycle and invalidation |
| HTTP | Axios | 1.7.7 | Credentialed gateway calls and interceptors |
| Validation | Zod | 4.5.4 | Runtime validation used by service/form code |
| Rich content | react-quill-new | 3.8.3 | Rich-text authoring |
| Localization | i18next / react-i18next | 26.4.0 / 17.0.12 | Vietnamese and English UI |
| Locale detection | i18next-browser-languagedetector | 8.2.1 | Stored language and browser detection |
| Dates | dayjs | 1.11.13 | Locale-aware date handling |
| Animation/icons | Motion / lucide-react | 13.1.0 / 0.468.0 | Transitions and icons; Hugeicons is also used |
| Spreadsheet import/export | xlsx | 0.18.5 | Vocabulary spreadsheet workflows |

The authentication store is a project-owned external store built with subscriptions and `useSyncExternalStore`. TanStack Table, TanStack Form, Zustand and Radix UI are not declared dependencies of this application; do not treat them as its architecture based on older documentation.

## Application architecture

```mermaid
flowchart TD
  Main[main.tsx and BrowserRouter] --> Providers[App: layout, Ant Design, QueryClient]
  Providers --> Guard[AuthGuard]
  Guard --> Shell[AdminShell and permission-aware navigation]
  Shell --> Router[PageRouter and route mapping]
  Router --> Pages[Feature pages and hooks]
  Pages --> Services[Domain API services]
  Services --> Client[Axios client and runtime parsing]
  Client --> Gateway[Backend HTTP gateway]
  Gateway --> SSE[Session termination SSE]
  SSE --> Session[Session synchronization and kickout modal]
```

[main.tsx](src/main.tsx) mounts React StrictMode and BrowserRouter. [App.tsx](src/App.tsx) composes layout context, Ant Design theme/locale, QueryClient, authentication guard, shell, page error boundary, toasts and session feedback. [PageRouter](src/routes/page.router.tsx) selects components through page keys and dynamic prefixes derived by [navigation.ts](src/routes/navigation.ts). This is not a conventional `<Routes>` tree with one route component per URL. Selected practice editors are lazy-loaded behind Suspense and skeletons.

```text
src/
  components/   Shared controls, tables, dialogs, rich text, skeletons, error boundaries
  config/       Gateway endpoint definitions and QueryClient defaults
  contexts/     Administration layout and appearance state
  features/     Auth, courses, exams, practice, submissions, users, RBAC and other domains
  hooks/        Shared session, edit-lock and interaction hooks
  i18n/         Translation bundles and UI text helpers
  layouts/      Shell, sidebar, authentication guard and session modal
  lib/          Browser storage, refresh coordination and utilities
  routes/       URL/page mappings and permission-aware page resolution
  services/     Shared Axios client and request error handling
  store/        Shared application state resources
  types/        API/domain types
  App.tsx       Root provider hierarchy
  main.tsx      Browser entry point
  index.css     Global styles and tokens
```

## Administrative modules and routes

All business pages below require an authenticated staff account and the relevant frontend method/path permission checks. `ADMIN` has a frontend bypass; custom staff and instructors receive a permission-dependent subset. Final authorization is always enforced by the backend. `/login` is the unauthenticated entry; denied/unknown pages use `/403` and `/404`.

| Route or route family | Implemented operations | Backend integration / access considerations |
| --- | --- | --- |
| `/dashboard` | Administrative overview and summary cards | User/system and domain analytics; availability depends on role grants. |
| `/users`, `/users/:id` | Learner listing, profiles, progress and exam-history inspection, account status and plan/data operations where permitted | `/users`, `/progress`, `/exams`; destructive resets and administrative subscription operations are restricted. |
| `/admins`, `/admins/create`, `/admins/:id/edit` | Staff account listing, creation and editing | `/auth/admin/users` and user/role data; ADMIN-only administration rules. |
| `/roles`, `/roles/create`, `/roles/:id/edit`, `/permissions` | Role creation/editing, permission matrices and permission synchronization | `/roles`, `/permissions`; essential administration grants and system-role constraints apply. |
| `/courses`, `/courses/create`, `/courses/:id/edit` | Course metadata, curriculum/modules/lessons, media, teacher-owned data and approval state | `/courses`, `/media`; approval and authoring operations have different grants. |
| `/course-learners`, `/course-learners/:courseId/reminders/:userId` | Enrollment/progress inspection and learner reminder history | `/progress` and `/notifications`. |
| `/course-qna` | Inspect questions, add answers and perform allowed moderation | `/courses/admin/qna`, question/answer endpoints. |
| `/course-exams`, `/course-exams/create`, `/course-exams/:id/questions`, `/courses/:id/scores` | Chapter/final assessment editing, questions and learner score reporting | Course/progress APIs, edit locks and server validation. |
| `/submissions/courses`, `/submissions/courses/:courseId/sessions/:sessionId` | Course assessment queue, session results, speaking/writing feedback and reviews | `/progress` teacher/session endpoints; claims, grading state and role/ownership checks. |
| `/submissions/practice/speaking`, `/submissions/practice/writing`, `/submissions/practice/:skill/:id` | Practice review queues, work inspection, feedback, independent assessment and permitted retries | `/practice` submission/review endpoints; not every staff member may retry a grading job. |
| `/practice/contexts` | Practice context hierarchy and ordering | `/practice/contexts`. |
| `/practice/listening`, `/practice/reading`, `/practice/speaking`, `/practice/writing`, `/practice/grammar`, `/practice/ipa` | Exercise authoring, question/audio/text content, filtering, deletion and restoration where supported | Skill-specific administrative `/practice/admin/...` endpoints and related taxonomy/media APIs. |
| `/practice/exams`, `/practice/exams/create`, `/practice/exams/:id/questions` | TOEIC exam/question composition and configuration | `/exams`, including edit locks and server-owned attempt rules. |
| `/practice/placement-tests`, `/practice/placement-tests/create`, `/practice/placement-tests/:id/questions` | Placement assessment management | Exam APIs with placement-specific configuration. |
| `/practice/exams/attempts/:id`, `/practice/placement-tests/attempts/:id`, `/users/:userId/attempts/:id` | Attempt answers/results, related score inspection and authorized adjustment | `/exams/admin/...`; source and learner context affect request selection. |
| `/vocabulary`, `/vocabulary/create`, `/vocabulary/:id/edit`, `/vocabulary/import` | Lexical items, meanings/examples, media/audio, contribution moderation and spreadsheet import | `/vocabulary` and `/media`; import outcomes are displayed rather than assumed successful. |
| `/public-decks` | Public flashcard deck inspection and allowed management | Flashcard/deck APIs with ownership and staff grants. |
| `/community` | Room/message moderation, pins, member restrictions and moderators | `/community`; moderator membership is separate from the account role system. |
| `/notifications` | Notification data and permitted campaign/template operations | `/notifications`; broadcast/template privileges are restricted. |
| `/analytics/posthog`, `/monitoring/betterstack` | Backend-proxied product analytics and operations telemetry | `/progress/analytics/posthog`, `/progress/monitoring/betterstack`; external credentials stay on the backend. |
| `/settings/plans` | Subscription plan configuration and payment-related administration | `/users/subscriptions/...`; restricted operations require ADMIN. |
| `/settings/ai` | Provider/model/prompt and free-tier/quota settings, usage and grading telemetry | `/ai` administrative APIs; provider secrets belong to backend-managed configuration. |
| `/profile`, `/profile/:id` | Staff profile views and account preferences | Auth/user APIs, with account/permission restrictions. |

Aliases and dynamic details are defined in [navigation.ts](src/routes/navigation.ts); the route table lists canonical families rather than every alias. The sidebar is configured separately in [sidebar.nav.config.ts](src/layouts/sidebar.nav.config.ts) and filtered by shared RBAC logic.

## Access control

[AuthGuard](src/layouts/auth.guard.tsx) initializes authentication, preserves a local return URL and redirects unauthenticated users to login. It rejects learner accounts through [isStaffRole](src/features/rbac/utils/rbac.access.ts): the system roles include `ADMIN`, `INSTRUCTOR`, and `STUDENT`, while additional non-learner staff role names may be assigned. Do not assume a fixed Moderator role or unrestricted instructor access.

[usePermission](src/features/rbac/hooks/use.permission.ts) exposes `can`, `hasAnyPermission`, `hasAllPermissions`, and module checks. [rbac.access.ts](src/features/rbac/utils/rbac.access.ts) centralizes page/menu decisions and ADMIN-only API keys. Components such as [Can](src/components/can.tsx) and page-specific checks control action visibility. The auth store loads and refreshes assigned permissions; method/path templates must match the backend permission model.

Frontend checks improve navigation and prevent presenting unavailable operations. They do not secure the API. The gateway applies its own JWT/current-identity/permission checks and domain services enforce enrollment, ownership, queue claims and other business rules. A visible page or a modified browser store never authorizes a backend operation.

## Authentication and API integration

- [auth.service.ts](src/features/auth/services/auth.service.ts) implements login/current-user/logout calls. [auth.store.ts](src/features/auth/store/auth.store.ts) coordinates account/profile/permission state, initialization and cleanup.
- Remember-me chooses localStorage or sessionStorage for access/user state. Current login code also stores a returned refresh token in a browser-readable cookie; the gateway separately sets its HTTP-only `admin_refresh_token` cookie using `x-client-app: admin`. This is not an exclusively HTTP-only-token frontend. Treat browser storage and cookies as sensitive, and audit XSS risks accordingly.
- [api.client.ts](src/services/api.client.ts) creates Axios with credentials, a configured base URL, a 30-second default timeout, bearer access tokens, `x-client-app: admin`, and correlation IDs.
- On eligible 401 errors it coordinates a token refresh, queues parallel requests and retries once. Login/refresh failures and account-blocked/session-terminated failures have distinct handling. [auth.session.ts](src/features/auth/helpers/auth.session.ts) revisions prevent old-session responses from updating a newer session.
- API helpers unwrap gateway envelopes and paginated responses; runtime parsing uses Zod where a service supplies a schema. `ApiRequestError` carries HTTP status and field errors for form feedback. Not every endpoint has the same response schema or a Zod parser.
- [use.session.sync.ts](src/hooks/use.session.sync.ts) uses session SSE and browser events to show the kickout modal and clear local state. Protect token-bearing stream URLs from unnecessary logging.
- Server data belongs in TanStack Query. Global defaults are stale after 20 seconds, retained for 10 minutes, retry once, do not refetch on focus and do refetch on mount. Individual feature queries may override those defaults.

## Authoring and review workflows

**Course and assessment authoring:** staff selects a course or exam, obtains the relevant editing context/lock where applicable, edits metadata/content/questions and uploads associated media through backend media services. Validation and mutation results update query data. A successful local editor state is not proof that a server save or approval succeeded. Edit-lock banners and renewal/release hooks coordinate competing authors.

**Teacher review:** staff opens a speaking/writing practice queue or course submission/session, inspects the learner's submitted work and existing grading evidence, claims/reviews through the allowed endpoint, then submits feedback or an authorized score change. Grading states, pending provider work and independent review are separate concepts. Display internal course scores out of 100 separately from estimated TOEIC L&R /990 and Speaking/Writing /200; [toeic.estimate.tsx](src/components/toeic.estimate.tsx) handles estimate presentation.

**Role administration:** an authorized administrator edits a role's method/path grants and assigns that role to accounts. Permission refresh/cache behavior affects active staff sessions. Essential ADMIN permissions and restrictions on system roles must be respected rather than bypassed by frontend labels.

**Vocabulary import:** spreadsheet data is parsed, validated and submitted through vocabulary APIs; row-level errors and results belong to the import workflow. Files and AI-generated content still require backend acceptance and moderation/publication where configured.

## Interface, state and localization

Shared components implement data tables, filtering/pagination, confirmation dialogs, sheets, rich-text content, media controls, empty states, skeletons, field errors and toasts. Ant Design and custom Tailwind components coexist. Layout context and CSS tokens support responsive navigation and light/dark appearance; do not replace this with a second unrelated theme system. Page/tab transitions use Motion where configured. There is no verified accessibility conformance or benchmark claim.

Forms use Ant Design/custom controls, local state and Zod/runtime validation where implemented. This is not a TanStack Form application. Lists rely on their own API/query pagination/filter contracts, not a universal TanStack Table grid.

[i18n.ts](src/i18n/i18n.ts) supports Vietnamese and English with Vietnamese fallback. It detects `i18nextLng` from localStorage, then browser language. Namespaces include `translation`, `practiceEditor` and `dashboard`; [ui.text.ts](src/i18n/ui.text.ts) supplies the additional `ui` text namespace. Ant Design and dayjs locales follow the selected language. Update matching Vietnamese/English resources, preserve interpolation placeholders and run `npm run i18n:check` when editing labels.

## Installation and configuration

Use npm and the checked-in lock file. The installed Vite package declares Node `^20.19.0 || >=22.12.0`; the repository CI selects Node 20 without a minor pin. Choose a runtime satisfying the dependency's minimum rather than assuming every Node 20 release works. There is no application-level engines field.

```bash
npm ci --legacy-peer-deps
```

Copy the sample, then configure its public build-time settings:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux use `cp .env.example .env`.

| Variable | Required / default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Required for a working gateway integration; no source default | Gateway origin, for example `http://localhost:8080` when that is your configured backend port. Business paths are `/auth`, `/courses`, etc.; do not append `/api` unless an external proxy explicitly maps it. |
| `VITE_R2_PUBLIC_URL` | Present in the sample and CI; no direct source consumer found in the current `src` tree | Retained deployment/sample media setting. Do not claim it configures all media resolution without checking the actual media helper/service. |

All `VITE_*` values are public client configuration. Never put R2 access secrets, database credentials, AI provider keys or backend internal secrets here. Vite replaces environment values at build time; restart the dev server or rebuild after changes. The development configuration does not define an API proxy: the gateway must allow the administration origin with credentialed CORS.

Start backend infrastructure/services and gateway, then:

```bash
npm run dev
```

Vite normally uses port 5173, but this configuration does not pin it or enable strictPort. Use the URL printed in the terminal; if another process uses the port, Vite may choose another. Authenticate with a staff account that already has backend permissions. No default administrator credentials or automatic account provisioning are documented.

## Commands and production build

| Command | Behavior |
| --- | --- |
| `npm run dev` | Vite development server and HMR. |
| `npm run build` | `tsc -b` followed by `vite build`; produces `dist/`. |
| `npm run preview` | Preview an existing production build with Vite; not a production hosting service. |
| `npm run lint` | Run ESLint. |
| `npm run i18n:check` | Check translation parity/placeholders and UI text coverage. |

There is no package-script automated test command. Query devtools render in development only. Runtime environment/credentials and external service availability must be verified separately from compilation.

## Deployment

[vercel.json](vercel.json) rewrites SPA requests to `/index.html` so direct navigation to dynamic client routes works. Its ignore command permits builds for `main` and `develop`; that does not prove a deployment currently exists. On another static host, deploy `dist/` and configure an equivalent history fallback while serving assets normally.

[.github/workflows/ci.yml](.github/workflows/ci.yml) installs dependencies and builds the application on Node 20. It is a build workflow, not a complete VPS/container deployment. There is no application Dockerfile in this repository. Configure public environment values in the hosting/build environment, rebuild, and use an HTTPS gateway with suitable CORS/cookie/SSE settings. A static bundle cannot read new server environment variables after deployment.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Dev server fails or dependency engine warnings appear | Use the Node minimum required by the installed Vite version and install from the lock file with the repository's peer-dependency approach. |
| Network/404 errors | Verify `VITE_API_BASE_URL`, the printed Vite port, gateway process, route prefix and credentialed CORS. |
| Login succeeds but access is denied | Check staff classification, assigned role permissions, ADMIN-only restrictions and gateway authorization. |
| Login loops or refresh fails | Check browser persistence, remember-me, both frontend and HTTP-only refresh cookies, `x-client-app`, gateway cookie policy and current session scope. |
| Edited permissions do not appear immediately | Refresh permissions/session data and inspect backend permission cache invalidation; do not hard-code access in the menu. |
| A direct `/courses/...` page returns a host 404 | Configure SPA history fallback to `/index.html`. |
| Uploaded media is unavailable | Inspect the returned media URL, gateway/R2 access, signed URL lifetime and media state; a declared R2 environment value alone does not establish a successful upload. |
| A grading job stays pending | Inspect its status/retry/review workflow and backend provider/queue state. Do not replace pending grades with zero. |
| A page crashes or an API returns field errors | Use the page boundary/toast/field-error feedback, inspect the failing endpoint and retain request correlation IDs without exposing credentials. |

## Integration and development guidelines

The [backend](../backend/README.md) owns identities, permissions, business validation, assessment state, media, payments and external provider integrations. The [web](../frontend-web/README.md) and [mobile](../frontend-mobile/README.md) applications consume the authored content and submit learner work to the same services. Changes become visible through backend data and query refresh/invalidation, not by sharing the administration browser store.

Use feature services and endpoint constants instead of duplicating HTTP/auth logic. Match new pages, sidebar items and action buttons to the same permission rules. Preserve session revisions, edit-lock release, query invalidation and error mapping. Do not expose backend credentials or claim an administrative API is secured only because its button is hidden.

The parent workspace's `npm run dev` opens mobile through Windows `cmd`, then starts backend/web/admin. It is a convenience command rather than this application's portable entry point. Avoid launching a second Vite/backend instance when that command is already running.

## License and verification limits

This application includes an [MIT license](LICENSE). That license file applies to this application; it does not establish the licensing of sibling repositories or external services.

This README reflects source/configuration inspection. Production availability, live role grants, provider credentials, performance and test coverage are not verified by repository contents. No fictional account, deployment status, third-party integration capability or universal action permission is implied by the module inventory.
