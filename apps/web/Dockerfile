# Build from the repository root: docker build -f apps/web/Dockerfile .
FROM node:26-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/web/package.json apps/web/
RUN npm ci --ignore-scripts --workspace=@app/web --include-workspace-root=false
COPY packages/shared packages/shared
COPY apps/web apps/web
RUN npm run build --workspace=@app/web

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/apps/web/.output .output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
