# Support Ticket Tracker

[![CI](https://github.com/virendranikam/support-ticket-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/virendranikam/support-ticket-tracker/actions/workflows/ci.yml)

A small web application that lets a support team create, find, update, close and delete tickets.

- **Backend:** C# 14, ASP.NET Core Web API on .NET 10, Entity Framework Core, SQL Server
- **Frontend:** React 19 with TypeScript, built with Vite
- **Tests:** xUnit (backend, against a real SQL Server database) and Vitest with Testing Library (frontend)

This repository is my submission for the Senior Full Stack Engineer technical assessment.
The other parts of the submission are in [REVIEW.md](REVIEW.md) (Part 2, code review) and
[BONUS.md](BONUS.md) (the AI/LLM design question).

| Desktop | Phone |
| --- | --- |
| <img src="docs/desktop.png" alt="Ticket list and summary on a desktop screen" width="620"> | <img src="docs/phone.jpg" alt="Ticket list on a phone screen" width="220"> |

## Contents

- [Run it locally](#run-it-locally)
- [Run the tests](#run-the-tests)
- [Run it with Docker](#run-it-with-docker)
- [The API](#the-api)
- [How the code is organised](#how-the-code-is-organised)
- [Technology choices and why](#technology-choices-and-why)
- [Assumptions](#assumptions)
- [Requirements checklist](#requirements-checklist)
- [What I would improve with more time](#what-i-would-improve-with-more-time)

## Run it locally

You need:

- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- [Node.js](https://nodejs.org/) 24.15 or later in the 24 LTS line
- SQL Server. On Windows, **LocalDB** works with no setup (it is installed with Visual Studio).
  Any other SQL Server works too, see the note below.

**1. Start the API and the frontend together**, from the project folder:

```bash
npm install
npm start
```

- The application: <http://localhost:5173>
- Swagger UI: <http://localhost:5080/swagger>

On first start in the Development environment the API creates the `SupportTicketTracker` database and
applies the migrations. The frontend's dev server forwards `/api` requests to the API. If the page
opens before the API is ready, it connects by itself a few seconds later.

To run them in separate terminals instead:

```bash
npm run start:api
npm run start:web
```

> **Using a SQL Server other than LocalDB:** set the connection string in an environment variable
> before starting the API, for example
> `ConnectionStrings__SupportTicketTracker="Server=localhost,1433;Database=SupportTicketTracker;User Id=...;Password=...;TrustServerCertificate=True"`.
>
> **Using an API on another address:** set `TICKET_API_URL` before starting the frontend or the
> seed script. The default is `http://localhost:5080`.

**2. Optional: add sample tickets**

```bash
cd frontend
npm run seed
```

> **Debugging in Visual Studio:** reloading the page during a request, or staying at a breakpoint for
> more than 30 seconds (the request timeout in the browser), cancels the request. Visual Studio may
> then pause on a `TaskCanceledException`. The API handles it, so choose Continue, or clear
> "Break when this exception type is user-unhandled" in the pop-up.

### Migrations

The migrations are in
[backend/src/SupportTicketTracker.Infrastructure/Persistence/Migrations](backend/src/SupportTicketTracker.Infrastructure/Persistence/Migrations).
To apply them by hand instead of at startup:

```bash
cd backend
dotnet tool restore
dotnet ef database update --project src/SupportTicketTracker.Infrastructure --startup-project src/SupportTicketTracker.Api
```

## Run the tests

```bash
cd backend
dotnet test
```

95 tests. The API tests start the real application in memory and run against a real SQL Server:
they create a throwaway database from the migrations and drop it afterwards. They use LocalDB by
default, so on Windows there is nothing to set up.

On macOS or Linux, or to use another server, start a SQL Server and point the tests at it with a
connection string that has no database name. This is also what the CI pipeline does:

```bash
docker run --detach --name support-ticket-tracker-tests --publish 1433:1433 \
  --env ACCEPT_EULA=Y --env MSSQL_SA_PASSWORD='<choose a strong password>' \
  mcr.microsoft.com/mssql/server:2022-latest

export SUPPORT_TICKET_TRACKER_TEST_CONNECTION_STRING="Server=localhost,1433;User Id=sa;Password=<the same password>;TrustServerCertificate=True"
dotnet test
```

```bash
cd frontend
npm test        # 67 tests
npm run lint
npm run build   # type-checks, then builds
```

## Run it with Docker

This starts SQL Server, the API and the frontend without installing .NET, Node or SQL Server.

```bash
cp .env.example .env        # then set MSSQL_SA_PASSWORD in .env
docker compose up --build
```

- Web application: <http://localhost:3000>
- Swagger UI: <http://localhost:5080/swagger>

This is a local demo stack, not a production setup: the API runs in the Development environment
and connects as `sa`, and both ports are bound to `localhost` only. The CI pipeline builds this
stack and creates a ticket through it on every push to `main` and on every pull request.

## The API

All paths start with `/api/tickets`. Requests and responses are JSON with the names from the brief's
data model, such as `created_at` and `in_progress`.

| Method | Path | What it does | Success | Errors |
| --- | --- | --- | --- | --- |
| `POST` | `/api/tickets` | Create a ticket | `201` with the ticket and a `Location` header | `400` |
| `GET` | `/api/tickets` | List tickets, newest first | `200` with one page | `400` |
| `GET` | `/api/tickets/{id}` | View one ticket | `200` | `404` |
| `PUT` | `/api/tickets/{id}` | Replace title, description, status and priority | `200` with the ticket | `400`, `404` |
| `PATCH` | `/api/tickets/{id}/status` | Change only the status | `200` with the ticket | `400`, `404` |
| `DELETE` | `/api/tickets/{id}` | Delete a ticket | `204` | `404` |
| `GET` | `/api/tickets/summary` | Count tickets per status and per priority | `200` | |

Every endpoint answers `503` when the database is not available, and an endpoint with a body
answers `415` when that body is not JSON.

List query parameters, all optional:

| Parameter | Meaning | Default |
| --- | --- | --- |
| `status` | `open`, `in_progress` or `closed` | all statuses |
| `search` | Text the title must contain, at most 120 characters (not case-sensitive) | no search |
| `page` | Page number, from 1 | `1` |
| `page_size` | Tickets per page, 1 to 100 | `20` |

A ticket:

```json
{
  "id": 12,
  "title": "Printer on floor 3 is offline",
  "description": "The paper jam light is blinking and the queue is stuck.",
  "status": "open",
  "priority": "medium",
  "created_at": "2026-11-30T16:48:02.117+00:00",
  "updated_at": "2026-11-30T16:48:02.117+00:00"
}
```

A list response wraps tickets in `{ "items": [...], "page": 1, "page_size": 20, "total_count": 13, "total_pages": 1 }`.

Every error has a [ProblemDetails](https://www.rfc-editor.org/rfc/rfc9457) body
(`application/problem+json`) with a `traceId`. Validation errors are keyed by field name. The one exception is a
value that cannot be read from the JSON body at all (an unknown status, or a number where text is
expected): ASP.NET Core keys those by JSON path, for example `$.status`.

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "One or more validation errors occurred.",
  "status": 400,
  "errors": { "title": ["Title must be at most 120 characters."] },
  "traceId": "00-79115a39dab4d86a5bad6ab846a207a7-885c5d7222f5a690-00"
}
```

## How the code is organised

```text
backend/
  src/
    SupportTicketTracker.Domain/          The Ticket entity, status and priority. Depends on nothing.
    SupportTicketTracker.Application/     Use cases (TicketManagementService), request and response
                                          models, and the ITicketRepository interface.
    SupportTicketTracker.Infrastructure/  EF Core: DbContext, mapping, repository, migrations.
    SupportTicketTracker.Api/             Controllers, JSON contract, error handling, Swagger, wiring.
  tests/
    SupportTicketTracker.Tests/           API tests against SQL Server, plus unit tests.
frontend/
  src/
    api/                 Typed models of the API contract and the HTTP client.
    features/tickets/    The page, list, details, create form, summary, API hooks, validation.
    components/          Shared components: dialog, notifications, segmented control, messages.
    hooks/               useDebouncedValue, useToast, useUnresolvedError.
    styles/              Design tokens and the stylesheets.
    test/                The fake ticket API and the test setup.
```

The backend projects reference each other in one direction only:

```text
Api ──► Application ──► Domain
 │           ▲
 └──► Infrastructure
```

`Application` defines `ITicketRepository` and `Infrastructure` implements it. So the business rules
do not depend on EF Core or ASP.NET Core, and the compiler rejects a reference in the wrong direction.

Where each concern lives:

- **Rules about a ticket** (title required and at most 120 characters, text is trimmed, timestamps):
  the `Ticket` entity. It can only be changed through its constructor, `Update` and `ChangeStatus`,
  so no caller can put a ticket into an invalid state.
- **Use cases** (create, list, view, update, change status, delete, summary):
  `TicketManagementService`.
- **SQL** (filtering, searching, paging, grouping): `TicketRepository`.
- **HTTP** (routes, status codes, JSON names, ProblemDetails): `TicketsController` and
  `ApiServiceCollectionExtensions`.

## Technology choices and why

**.NET 10.** The brief asks for .NET 8 or later. .NET 8 reached end of support in November 2026,
so I used the current long-term support release.

**Controllers, not minimal APIs.** `[ApiController]` validates request models and returns a `400`
ProblemDetails response automatically, which is exactly the error behaviour the brief asks for.

**Four small backend projects.** One entity does not need much architecture, and I kept each project
small. Separate projects make the dependency direction a compile-time rule instead of a convention.
I deliberately left two things out. `TicketManagementService` has no interface: the controller is
allowed to depend on the application layer directly, so an interface would add a file and no benefit.
`ITicketRepository` exists for a different reason. It is the one place where the dependency has to
point the other way, so that the use cases do not reference EF Core. And there is no mapping
library, because one `TicketResponse.FromTicket(ticket)` method does the job.

**The JSON contract uses the brief's names.** The brief names the fields `created_at`, `updated_at`
and `in_progress`, so the API uses those names exactly, in the body and in the query string. This
takes a naming policy that is built into .NET (`JsonNamingPolicy.SnakeCaseLower`), a small enum
converter for the JSON body and a matching model binder for the query string, which share one helper
so that a value is spelled the same way everywhere. The converter also rejects numbers such as
`"status": 1` and answers an unknown value with "Value must be one of: open, in_progress, closed."

**Data annotations for validation.** They are built in and need no extra package. The `Ticket`
entity checks the same rules again, so they hold even if a future caller skips request validation.

**EF Core details.**

- Status and priority are stored as text (`Open`, `InProgress`, `Closed`) with check constraints.
  The data stays readable, and reordering the enum cannot silently change what stored rows mean.
- The summary is one `GROUP BY Status, Priority` query that returns at most nine rows. The service
  folds those into the two breakdowns. Because both breakdowns come from one query, their totals
  always agree. A test asserts that exactly one `GROUP BY` statement is sent.
- Each of the three indexes is for one query. `(Status, Priority)` lets the summary read a narrow
  index instead of the table, `(Status, CreatedAt)` lets SQL Server read a filtered list newest first
  without sorting, and `CreatedAt` does the same for the unfiltered list.
- Delete uses `ExecuteDeleteAsync`: one `DELETE` statement, and the affected row count tells me
  whether the ticket existed.
- Search uses `LIKE` with a parameter. EF Core escapes `%` and `_`, so users can search for them
  literally, and the term can never be executed as SQL.

**Tests run against real SQL Server.** The in-memory provider and SQLite translate queries
differently from SQL Server and do not enforce the same constraints. A test that passes against
them does not prove that the SQL Server query works. The cost is that the tests need a SQL Server,
which LocalDB (on a developer machine) and a container (in CI) provide. Only the use cases and the
entity have additional unit tests, because their rules do not depend on the database.

**`TimeProvider` for timestamps.** The service asks an injected clock for the time, so tests can
assert exact `created_at` and `updated_at` values and move time forward.

**Frontend.**

- **TanStack Query** handles caching and loading and error state, and refreshes the list and summary
  after each change. Requests are not cancelled when a filter changes: they are small and debounced,
  and a late answer is only cached, never shown for another filter.
  Hand-written `useEffect` fetching would need the same logic and is easy to get subtly wrong, for
  example when a slow response for an old search term arrives after a newer one.
- **Plain CSS** with design tokens, written mobile-first. The summary charts are a few CSS bars, so
  no chart library is needed. Dialogs are native `<dialog>` elements, which bring focus trapping and
  Escape handling. The only other runtime dependencies are an icon set (lucide-react) and a
  self-hosted font (Figtree).
- **Failures stay visible and recoverable.** When the ticket service is unavailable, the page shows
  one message and keeps retrying every five seconds. If tickets are already on screen they stay
  there, marked as possibly out of date. A request that gets no answer is given up after 30 seconds.
- **Keyboard and screen reader use.** Status changes keep focus where it was, focus moves to the list
  heading when the focused ticket disappears, and notifications are announced.
- **No `any`.** TypeScript runs in strict mode and the linter (oxlint) treats explicit `any` as an
  error. The types in [ticketContracts.ts](frontend/src/api/ticketContracts.ts) mirror the API contract.
- **Same origin.** The browser calls `/api` on the frontend's own origin (Vite proxies in
  development, nginx in Docker). The API therefore needs no CORS policy.

## Assumptions

1. **Description** is optional and limited to 4000 characters. The brief gives no limit, and an
   unbounded text field is an easy way to abuse an API.
2. **Creating a ticket:** status defaults to `open` and priority to `medium` when they are left out.
   Both can be supplied.
3. **Updating a ticket** with `PUT` replaces all four editable fields, so status and priority are
   required. I added `PATCH /api/tickets/{id}/status` for the frontend's status dropdown. Without it,
   a status change made from a list that is a few minutes old would resend the old title,
   description and priority and silently undo someone else's edit.
4. **Title and description are trimmed.** A title of only spaces is rejected. The length limits
   apply to the trimmed text, because that is what is stored.
5. **Timestamps** are set by the server in UTC. `updated_at` changes on every successful update.
6. **Ids** are SQL Server identity integers. They are unique and increasing, but SQL Server does not
   guarantee they are consecutive.
7. **The list** is ordered newest first. Search matches any part of the title and follows the
   database collation, which is not case-sensitive by default.
8. **The summary** counts all tickets. It does not follow the list's filter and search. The number
   shown as "active tickets" is open plus in progress.
9. **Delete** removes the row permanently. The frontend asks for confirmation first.
10. **There is no login.** Authentication is a nice-to-have in the brief and I did not build it, so
    every endpoint is open. This application must not be exposed to the internet as it is.
11. **The create form** asks for title, description and priority. A new ticket starts as `open`.

## Requirements checklist

### Backend

| # | Requirement | Where |
| --- | --- | --- |
| 1 | Create, list, view, update and delete endpoints | [TicketsController.cs](backend/src/SupportTicketTracker.Api/Controllers/TicketsController.cs) |
| 2 | Filter by status, search by title, pagination | [TicketRepository.ListAsync](backend/src/SupportTicketTracker.Infrastructure/Persistence/TicketRepository.cs), [TicketListCriteria.cs](backend/src/SupportTicketTracker.Application/Tickets/TicketListCriteria.cs) |
| 3 | Validation, status codes, ProblemDetails | Request models in [Application/Tickets](backend/src/SupportTicketTracker.Application/Tickets), [ApiServiceCollectionExtensions.cs](backend/src/SupportTicketTracker.Api/ApiServiceCollectionExtensions.cs), [ErrorHandling](backend/src/SupportTicketTracker.Api/ErrorHandling) |
| 4 | EF Core with SQL Server, migrations, async, dependency injection | [Infrastructure](backend/src/SupportTicketTracker.Infrastructure) |
| 5 | Summary endpoint computed in the database | [TicketRepository.CountByStatusAndPriorityAsync](backend/src/SupportTicketTracker.Infrastructure/Persistence/TicketRepository.cs), verified by [GetTicketSummaryTests.cs](backend/tests/SupportTicketTracker.Tests/Api/GetTicketSummaryTests.cs) |
| 6 | At least 3 automated tests | 95 tests in [backend/tests](backend/tests/SupportTicketTracker.Tests), plus 67 frontend tests |
| 7 | Swagger/OpenAPI | <http://localhost:5080/swagger> |

### Frontend

| # | Requirement | Where |
| --- | --- | --- |
| 1 | Ticket list with status filter and search | [TicketsPage.tsx](frontend/src/features/tickets/TicketsPage.tsx), [TicketListFilters.tsx](frontend/src/features/tickets/TicketListFilters.tsx) |
| 2 | Create form with client-side validation | [CreateTicketDrawer.tsx](frontend/src/features/tickets/CreateTicketDrawer.tsx), [createTicketValidation.ts](frontend/src/features/tickets/createTicketValidation.ts) |
| 3 | Change status and delete | [TicketStatusSelect.tsx](frontend/src/features/tickets/TicketStatusSelect.tsx), [DeleteTicketDialog.tsx](frontend/src/features/tickets/DeleteTicketDialog.tsx) |
| 4 | Loading and error states | [TicketList.tsx](frontend/src/features/tickets/TicketList.tsx), [ServiceUnavailablePanel.tsx](frontend/src/components/ServiceUnavailablePanel.tsx) |
| 5 | Summary panel using the summary endpoint | [TicketSummaryPanel.tsx](frontend/src/features/tickets/TicketSummaryPanel.tsx) |
| 6 | Works on desktop and mobile | [styles](frontend/src/styles), screenshots above |
| 7 | Typed models, no `any` | [ticketContracts.ts](frontend/src/api/ticketContracts.ts), [.oxlintrc.json](frontend/.oxlintrc.json) |

### Nice to have

| Item | Status |
| --- | --- |
| Docker Compose setup | Done: [docker-compose.yml](docker-compose.yml). The CI pipeline builds it and creates a ticket through it. |
| CI pipeline | Done: [.github/workflows/ci.yml](.github/workflows/ci.yml), GitHub Actions. |
| JWT login | Not done. See below for how I would add it. |
| Live deployment on Azure | Not done. |

## What I would improve with more time

**Security**

- **Login.** Add JWT bearer authentication, require it on `POST`, `PUT`, `PATCH` and `DELETE`,
  and leave reads open or not depending on the product decision. Tokens would come from an identity
  provider such as Microsoft Entra ID rather than a home-made user table.
- Rate limiting, and a least-privilege SQL login in the Docker setup instead of `sa`.

**Correctness when several people work at once**

- **Optimistic concurrency.** A status change can no longer overwrite other fields, but two team
  members who both send a full `PUT` for the same ticket still get "last save wins". I would add a
  `rowversion` column, return it as an `ETag`, and require `If-Match` on updates, answering `412`
  when the ticket has changed.

**Scale**

- A leading-wildcard `LIKE` cannot use an index, so title search scans the table. For a large table
  I would use a full-text index.
- Offset paging gets slower on deep pages. Keyset paging on `(CreatedAt, Id)` would fix that.

**Product**

- Editing title, description and priority in the UI. The API supports it (`PUT`); the UI only
  changes status.
- Keeping the filter, search and page in the URL, so a view can be bookmarked and shared.

**Operations**

- Health check endpoints, structured logs with a correlation id, and OpenTelemetry traces.
- Deployment to Azure App Service with Azure SQL, using a managed identity instead of a password,
  and applying migrations from the pipeline with a migration bundle. The API would also check its
  configuration at startup instead of failing on the first request.
- Browser end-to-end tests with Playwright.

## A note on AI assistance

The brief allows AI coding assistants, and I used one while building this.
