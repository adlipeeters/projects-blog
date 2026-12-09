# dropzone-store

Dropzone is an outdoor and climbing gear marketplace on AWS: sellers list products and upload
photos, shoppers browse, fill a cart and check out. The first article describes the target
architecture and why each part is there. Later articles build one part at a time.

![Dropzone target architecture](docs/diagrams/dropzone-target-architecture.svg)

The diagram source is `docs/diagrams/dropzone-target-architecture.drawio`.

## What is in this folder today

The first slice of that design, not the whole target:

- `api/`: a NestJS API on Node 24 with Prisma 7 and PostgreSQL. Catalog, cart, checkout with stock
  checks, and order history. Customers sign in with Cognito; a dev token mode works locally.
- `web/`: a small React and Vite storefront.
- `infra/`: Terraform for one Region and two AZs: CloudFront, a private S3 bucket for the
  storefront, an ALB, the API on ECS Fargate, Aurora PostgreSQL Serverless v2 and Cognito.
  `docs/diagrams/dropzone-v0-architecture.*` shows this slice.

## Run it locally

Requires Node 24 (pnpm picks it up from `.npmrc`), pnpm and Docker.

```bash
make install
make db-local   # Postgres in Docker, migrations and seed data
make dev-api    # API on :3001
make dev-web    # storefront on :5173
make check      # typecheck, lint and unit tests
```

`make help` lists every target.

## Deploying

`make plan` shows what Terraform would create. `make up` deploys the stack, which creates AWS
resources that cost money every hour they exist, and `make destroy` removes them. Nothing here
deploys on its own.

## Articles

- How I Would Architect a Production-Ready Marketplace on AWS
