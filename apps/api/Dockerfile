# Build from the repository root: docker build -f apps/api/Dockerfile .
FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN npm ci --omit=dev --workspace=@app/api --include-workspace-root=false

COPY packages/shared packages/shared
COPY apps/api apps/api

USER node
WORKDIR /app/apps/api
EXPOSE 3001
# Node runs the TypeScript directly, so there is no build step.
CMD ["node", "src/server.ts"]
