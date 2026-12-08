# Brisq

Write once, publish everywhere. Brisq takes a single post and publishes
it to LinkedIn, Instagram and Facebook through an async, failure-safe
pipeline.

| Platform  | Status         |
|-----------|----------------|
| LinkedIn  | ✅ Live        |
| Instagram | 🚧 In progress |
| Facebook  | 🚧 In progress |

[![auth](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/auth.yaml/badge.svg)](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/auth.yaml)
[![gateway](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/gateway.yaml/badge.svg)](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/gateway.yaml)
[![post](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/post.yaml/badge.svg)](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/post.yaml)
[![publisher](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/publisher.yaml/badge.svg)](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/publisher.yaml)
[![asset](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/asset.yaml/badge.svg)](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/asset.yaml)

## Demo

https://github.com/user-attachments/assets/6acff22b-587b-4e3e-9083-f6c12272b59b

**Live:** https://brisq-social.online

Register and look around freely. Publishing needs a connected LinkedIn
account and posts to your real feed, so the video above shows the
full flow end to end.

## How it works

```mermaid
flowchart LR
    client[Next.js client] --> gateway

    gateway --> auth
    gateway --> post
    gateway --> asset

    auth --- authdb[(auth DB)]
    post --- postdb[(post DB)]
    asset --> s3[(S3)]

    post -- publish job --> jobs[[publish_jobs]]
    jobs --> publisher
    jobs -. failed .-> dlq[[dead-letter queue]]

    publisher -- get token --> auth
    publisher -- check status --> post
    publisher -- read image --> s3
    publisher --> linkedin([LinkedIn API])

    publisher -- status update --> updates[[post_status_updates]]
    updates --> post

    post -- job result --> results{{job_results exchange}}
    results -.-> notification["notification (planned)"]
```

1. The client sends a post through the gateway, which verifies the JWT locally.
2. The post service saves it as pending and puts a publish job on RabbitMQ.
3. The publisher picks up the job, gets the user's LinkedIn token from auth, uploads the image from S3 and publishes the post.
4. The result goes back to the post service through a status queue, and the post service updates the post and broadcasts a job-result event.
5. Each platform is a separate publisher handler, so adding a platform means writing a new handler.

## What happens when things fail

Publishing goes through an API I don't control, and LinkedIn has no idempotency key.
So one rule drives everything below: a duplicate post is worse than a failed one.

### The publisher crashes after LinkedIn accepted the post
RabbitMQ redelivers any job that wasn't acked. Before posting, the publisher checks the post's status: a redelivered job that's still PENDING may already be live, so it's failed as `UNKNOWN_OUTCOME` instead of posted again. Trade-off: a crash *before* posting is treated the same way.

→ [`jobStatusDecision.ts`](publisher/src/messaging/jobStatusDecision.ts), [`jobConsumer.ts`](publisher/src/messaging/jobConsumer.ts)

### LinkedIn returns a 5xx or times out
Only 429 and 503 are retried, with backoff that respects `Retry-After` up to 8 seconds, because those mean LinkedIn didn't process the request. A 500, 502, 504, a 10-second timeout or a network error might have published, so the post is failed as `UNKNOWN_OUTCOME` instead. Image uploads also retry on 500, 502 and 504, since uploading twice is harmless.

→ [`linkedin.handler.ts`](publisher/src/handlers/linkedin.handler.ts), [`retryWithBackoff.ts`](publisher/src/utils/retryWithBackoff.ts)

### The LinkedIn token dies
A 401 from LinkedIn invalidates the stored token and fails the post with "LinkedIn session expired — reconnect to retry", instead of using up retries. Once reconnected, the retry endpoint queues it again, and it only allows retries in this case: a rejected token means the post definitely didn't go out.

→ [`markTokenDeadAndFail.ts`](publisher/src/handlers/markTokenDeadAndFail.ts), [`post.repository.ts`](post/src/repositories/post/post.repository.ts)

### LinkedIn succeeded, but reporting the status failed
The post is live, but the status update couldn't be sent to the post service. The job is acked anyway, because retrying would post it twice. The post stays PENDING, and the UI shows "Taking longer than usual" after 10 minutes. A background job that settles posts stuck in PENDING is planned.

→ [`linkedin.handler.ts`](publisher/src/handlers/linkedin.handler.ts), [`jobConsumer.ts`](publisher/src/messaging/jobConsumer.ts)

### Poison messages
`publish_jobs` has a dead-letter exchange. A message that fails validation, or a job that fails for good, is rejected without requeue and lands in `publish_jobs_dead`, where it can be inspected instead of looping forever.

→ [`rabbitmq.ts`](common/src/messaging/rabbitmq.ts), [`JobEntity.ts`](publisher/src/entities/JobEntity.ts)

## Engineering decisions

### JWTs are verified at the gateway, not by calling Auth
Every authenticated request is checked locally with the JWT secret, so no request pays for an extra network hop to Auth, and Auth being slow doesn't slow down everything else. The cost is that a JWT can't be revoked once issued. That's why access tokens only live 15 minutes, and the real session lives in a refresh token.

→ [`authMiddleware.ts`](common/src/middleware/authMiddleware.ts)

### Refresh tokens are rotating, revocable sessions
Each refresh token is stored only as a SHA-256 hash, replaced on every use, and revoked on logout. Two tabs refreshing at the same moment would log one of them out, so the old token stays valid for a 30-second grace period after rotation. Trade-off: a stolen old token also works for those 30 seconds. I ruled out a Redis denylist at the gateway: it would make the gateway stateful and add one more thing that can take every request down.

→ [`refresh.service.ts`](auth/src/services/auth/refresh.service.ts)

### RabbitMQ over BullMQ
Brisq needs two messaging patterns: a durable job queue (publish jobs with manual acks and a dead-letter queue) and pub/sub (job results fanned out on an exchange, for the planned notification service to subscribe to). RabbitMQ does both natively, plus publisher confirms, so a job is only treated as queued once the broker has it. BullMQ is a job queue on top of Redis, so pub/sub would have meant a second system.

→ [`rabbitmq.ts`](common/src/messaging/rabbitmq.ts)

### PostgreSQL over MongoDB
Brisq's data is linked records: a post has one status per platform, and a user has sessions and LinkedIn tokens. That's relational data, so I used a relational database. Foreign keys keep every row tied to its parent, and one query returns a post with all its statuses. I knew MongoDB better, so this was also a deliberate choice to learn SQL properly.

→ [`post.repository.ts`](post/src/repositories/post/post.repository.ts)

### OAuth built by hand, no Passport
I wanted to understand the flow rather than configure it: the authorization redirect, a random `state` value checked on the callback to block CSRF, and the code-for-token exchange. Auth is the only service that holds LinkedIn tokens. The publisher asks for one through an internal endpoint protected by a shared secret.

→ [`linkedin.service.ts`](auth/src/services/oauth/linkedin.service.ts)

### Why microservices
I chose microservices to learn how distributed systems behave by building one, not because Brisq needs the scale. Splitting it into five services forced me to solve problems a single app never shows: services proving their identity to each other with a shared secret, the gateway turning an unreachable service into a 503, publish jobs and results passing through RabbitMQ, separate databases, and an independent CI pipeline and image for each service. A monolith would have been simpler for an app this size. That was the trade-off I accepted to learn this.

## Tech stack & CI/CD

- **Backend:** Node.js, TypeScript, Express, PostgreSQL + Prisma, RabbitMQ, AWS S3
- **Frontend:** Next.js, React Query, Tailwind CSS, shadcn/ui
- **Testing & infra:** Jest, Supertest, Docker, GitHub Actions, Amazon ECR, AWS EC2, Vercel

Each service has its own CI workflow that runs only when that service or the shared `common` package changes. Every push to `dev` or `main` runs type checks and tests; on `main`, a passing build is pushed to Amazon ECR as a Docker image.

→ [`service-ci.yaml`](.github/workflows/service-ci.yaml)

## Running locally

Brisq runs against real services, so running it locally needs your own LinkedIn developer app and an AWS S3 bucket. To just see it working, use the live demo.

<details>
<summary>Setup steps</summary>

1. Create a root `.env` with the Postgres and RabbitMQ credentials used in `docker-compose.yml`.
2. Create a `.env.development` in each service. The required variables are listed in its `src/config/env.ts`.
3. Run `docker compose up --build`. The gateway listens on http://localhost:3000.
4. In `client/`, set `GATEWAY_URL=http://localhost:3000` in `.env.local`, then run `npm install && npm run dev` and open http://localhost:8000.

</details>

## Roadmap

1. Facebook & Instagram publishing
2. Real-time notifications (WebSocket service subscribed to job results)
3. Scheduled posts
4. Observability (Prometheus + Grafana)
5. Kubernetes deployment
