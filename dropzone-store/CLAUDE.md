# Agent rules for the Dropzone store

The code behind the Dropzone series: an outdoor-gear marketplace on AWS. Article 1 describes the
target architecture; later articles build one part at a time.

## The spec is the source of truth

`docs/SPEC.md` governs this project: scope, architecture, targets, known gaps and what each
article measures. Change the spec first, then the code. The spec is gitignored because it holds
the unpublished article plan. If it is not on disk, say so instead of guessing.

## Rules

- Payment is a stub that always succeeds. No invoices, refunds or payment providers.
- Never run `terraform apply`, `make deploy` or anything that creates AWS resources without the
  author asking for it in that moment. The stack costs money every hour it exists.
- Articles state only what a run measured. Never fill a number from AWS documentation.
- Logs never contain tokens, emails or addresses.
- Migrations are reviewed SQL files from `prisma migrate dev`. No `db push` against AWS.

## Conventions

- Resource names `dzs-{env}-{name}`, tags `Project = dropzone-store`, `Env`, `ManagedBy`.
- One `dev` env in `eu-central-1`, AZs `a` and `b`.
- Node 24 (pnpm `use-node-version`), NestJS 12, TypeScript strict with `noUncheckedIndexedAccess`, Prisma 7 with the `pg`
  driver adapter, pnpm workspaces (`api`, `web`, `loadtest`).
- Terraform for all infrastructure, the Makefile as the command surface, `make check` as the gate.
- A git tag per article: `part-01`, `part-02`, ...
