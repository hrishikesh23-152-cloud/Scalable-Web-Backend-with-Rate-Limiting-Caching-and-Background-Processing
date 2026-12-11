# Architecture Diagram

This project is a TypeScript/Express backend that combines HTTP API routing, authentication, business logic, PostgreSQL persistence, Redis caching and rate limiting, Cloudinary image storage, Google OAuth, and an asynchronous BullMQ worker in a modular monolithic deployment model.

## Application Architecture

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart TD
    subgraph Client["Client Layer"]
        ApiClient["Web or API Client"]
    end
    subgraph App["Express Application"]
        Routes["Route and Controller Layer"]
        Middleware["Authentication and Cross-cutting Middleware"]
        Services["Business Logic Services"]
        Repositories["PostgreSQL Repositories"]
    end
    subgraph Worker["Background Processing"]
        JobQueue["BullMQ Queue"]
        WorkerProcess["Cloudinary Delete Worker"]
    end
    subgraph Data["Data and Cache Layer"]
        Postgres[("PostgreSQL")]
        Redis[("Redis")]
    end
    subgraph External["External Services"]
        Google["Google OAuth"]
        Cloudinary["Cloudinary"]
    end

    ApiClient -->|"HTTP JSON requests"| Routes
    Routes -->|"validates and authorizes"| Middleware
    Middleware -->|"calls"| Services
    Routes -->|"delegates"| Services
    Services -->|"queries and updates"| Repositories
    Repositories -->|"SQL"| Postgres
    Services -->|"cache and rate-limit operations"| Redis
    Routes -->|"OAuth flow"| Google
    Google -->|"profile and authorization code"| Routes
    Services -->|"image upload"| Cloudinary
    Services -->|"enqueue delete job"| JobQueue
    JobQueue -->|"consume job"| WorkerProcess
    WorkerProcess -->|"delete image"| Cloudinary
```

### Technology Stack Summary

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Runtime | Node.js with TypeScript | TypeScript 7.0.2 | Application and worker runtime |
| Web framework | Express | 5.2.1 | HTTP routing and middleware |
| Validation | Zod | 4.6.5 | Request schema validation |
| Authentication | JSON Web Tokens | 9.0.3 | Stateless access-token authentication |
| Password security | bcryptjs | 3.0.3 | Password hashing and verification |
| OAuth | google-auth-library | 11.0.0 | Google authorization and profile exchange |
| Database | PostgreSQL | 16 in Docker | Persistent users, tasks, and banners |
| Database client | pg | 8.22.0 | PostgreSQL connection pool and SQL queries |
| Cache and rate limit | Redis with ioredis | Redis 7 and ioredis 5.11.1 | Cache storage and IP request counting |
| Background jobs | BullMQ | 5.81.2 | Deferred Cloudinary image deletion |
| File handling | Multer | 2.0.2 | In-memory image upload |
| External media | Cloudinary SDK | 2.10.0 | Image upload and deletion |
| Logging | Pino | 10.3.1 | Structured application logs |

### Data Storage & External Services

PostgreSQL stores users, support tasks, and banner metadata through a shared pg connection pool. Redis provides a short-lived cache for admin task and banner reads and supports an IP-based 5-request-per-60-second rate limiter. Google OAuth supplies identity information for Google login, while Cloudinary stores banner image assets. BullMQ uses the Redis instance as both a queue backend and job transport for the separate delete image worker process.

### Key Architectural Decisions

- The application follows a route to service to repository structure, keeping HTTP handling, business rules, and SQL access in separate layers.
- Authentication and authorization are enforced by middleware using signed JWT payloads and a role check for admin endpoints.
- Redis is used for cross-cutting caching and rate limiting, with cache entries invalidated after relevant writes.
- Banner deletion is decoupled through a BullMQ job with retries and exponential backoff, executed by a separate worker process.

## Component Relationships

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart LR
    subgraph PresentationLayer["Presentation"]
        cHealth["Health Route"]
        cAuth["Auth Routes"]
        cTask["Task Routes"]
        cAdmin["Admin Routes"]
        cBanner["Banner Routes"]
    end
    subgraph MiddlewareLayer["Middleware"]
        cAuthMiddleware["JWT Authentication"]
        cAdminMiddleware["Admin Authorization"]
        cRateLimit["Redis Rate Limiter"]
        cValidation["Zod Validation"]
        cUpload["Multer Upload"]
        cErrors["Error Handler"]
    end
    subgraph BusinessLayer["Business Logic"]
        cAuthService["Auth Service"]
        cTaskService["Task Service"]
        cAdminService["Admin Service"]
        cBannerService["Banner Service"]
    end
    subgraph DataAccessLayer["Data Access"]
        cUserRepo["User Repository"]
        cTaskRepo["Task Repository"]
        cAdminRepo["Admin Repository"]
        cBannerRepo["Banner Repository"]
    end
    subgraph InfrastructureLayer["Infrastructure"]
        cPostgres[("PostgreSQL")]
        cRedis[("Redis")]
        cQueue["BullMQ Queue"]
        cWorker["Delete Image Worker"]
        cGoogle["Google OAuth"]
        cCloudinary["Cloudinary"]
    end

    cAuth -->|"validate"| cValidation
    cAuth -->|"authenticate"| cAuthMiddleware
    cTask -->|"authenticate and limit"| cAuthMiddleware
    cTask -->|"rate limit"| cRateLimit
    cAdmin -->|"authenticate"| cAuthMiddleware
    cAdmin -->|"authorize admin"| cAdminMiddleware
    cBanner -->|"authorize admin"| cAdminMiddleware
    cBanner -->|"validate image"| cUpload
    cAuth -->|"delegate"| cAuthService
    cTask -->|"delegate"| cTaskService
    cAdmin -->|"delegate"| cAdminService
    cBanner -->|"delegate"| cBannerService
    cAuthService -->|"find and create users"| cUserRepo
    cTaskService -->|"CRUD operations"| cTaskRepo
    cAdminService -->|"search and status updates"| cAdminRepo
    cBannerService -->|"banner metadata"| cBannerRepo
    cUserRepo -->|"SQL"| cPostgres
    cTaskRepo -->|"SQL"| cPostgres
    cAdminRepo -->|"SQL"| cPostgres
    cBannerRepo -->|"SQL"| cPostgres
    cAuthService -->|"OAuth profile exchange"| cGoogle
    cBannerService -->|"upload"| cCloudinary
    cBannerService -->|"enqueue deletion"| cQueue
    cQueue -->|"dequeue"| cWorker
    cWorker -->|"destroy image"| cCloudinary
    cRateLimit -->|"IP counters"| cRedis
    cAdminService -->|"cache reads and invalidation"| cRedis
    cBannerService -->|"cache reads and invalidation"| cRedis
    cErrors -.->|"formats failures"| PresentationLayer
```

### Component Inventory

| Component | Layer | Type | Responsibility |
|---|---|---|---|
| Health Route | Presentation | Express route | Reports application availability |
| Auth Routes | Presentation | Express route | Registration, login, current-user, and Google OAuth endpoints |
| Task Routes | Presentation | Express route | Creates and manages user-owned support tasks |
| Admin Routes | Presentation | Express route | Searches and updates all tasks for administrators |
| Banner Routes | Presentation | Express route | Uploads, lists, and deletes banner assets |
| JWT Authentication | Middleware | Cross-cutting middleware | Requires and verifies Bearer access tokens |
| Admin Authorization | Middleware | Cross-cutting middleware | Restricts protected operations to ADMIN users |
| Redis Rate Limiter | Middleware | Cross-cutting middleware | Limits requests by client IP |
| Zod Validation | Middleware | Cross-cutting middleware | Validates authentication request bodies and OAuth queries |
| Multer Upload | Middleware | Upload middleware | Parses one image into memory and enforces image type and size |
| Error Handler | Middleware | Cross-cutting middleware | Normalizes validation, application, and server errors |
| Auth Service | Business Logic | Service | Handles credentials, password hashing, JWT issuance, and Google account linking |
| Task Service | Business Logic | Service | Validates titles and invokes user-scoped task operations |
| Admin Service | Business Logic | Service | Applies task filters, status validation, cache reads, and cache invalidation |
| Banner Service | Business Logic | Service | Coordinates image upload, metadata storage, cache invalidation, and queued deletion |
| User Repository | Data Access | SQL repository | Performs user lookup and creation queries |
| Task Repository | Data Access | SQL repository | Performs user-scoped support task CRUD |
| Admin Repository | Data Access | SQL repository | Performs admin task search and status updates |
| Banner Repository | Data Access | SQL repository | Stores and deletes banner metadata |
| PostgreSQL | Infrastructure | Relational database | Persists application domain data |
| Redis | Infrastructure | Cache and broker dependency | Stores cached reads and request counters |
| BullMQ Queue | Infrastructure | Message queue | Schedules Cloudinary deletion jobs |
| Delete Image Worker | Infrastructure | Background worker | Processes image deletion jobs with retries |
| Google OAuth | Infrastructure | External identity API | Generates authorization URLs and verifies Google profiles |
| Cloudinary | Infrastructure | External image service | Stores and removes banner images |
