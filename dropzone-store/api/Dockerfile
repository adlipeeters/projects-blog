# The API image. Build from the project root: docker build -f api/Dockerfile .
# The same image runs the one-off migrate-and-seed task (make db-migrate), which is why the
# Prisma CLI and tsx are runtime dependencies.

FROM node:24.23.0-slim AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY api/package.json api/prisma.config.ts api/
COPY api/prisma api/prisma
RUN pnpm install --frozen-lockfile --filter @dropzone/api
COPY api/tsconfig.json api/tsconfig.build.json api/
COPY api/src api/src
RUN pnpm --filter @dropzone/api build

FROM node:24.23.0-slim
WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY api/package.json api/prisma.config.ts api/
COPY api/prisma api/prisma
RUN pnpm install --frozen-lockfile --prod --filter @dropzone/api \
  && rm -rf /root/.cache /root/.local/share/pnpm
COPY --from=build /app/api/dist api/dist
COPY api/scripts api/scripts

# Aurora connections verify the server certificate against this bundle (DB_SSL=verify).
ADD --chmod=644 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem api/certs/global-bundle.pem

WORKDIR /app/api
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
