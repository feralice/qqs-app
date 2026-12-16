# Build context: repository root (npm workspaces share one lockfile).
FROM node:22-slim

WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY packages/contracts/package.json packages/contracts/
COPY frontend/package.json frontend/
RUN npm ci -w @qqs/backend -w @qqs/contracts --ignore-scripts && npm cache clean --force

COPY packages/contracts packages/contracts
COPY backend backend

ENV NODE_ENV=production HOST=0.0.0.0 PORT=3333
WORKDIR /app/backend
USER node
EXPOSE 3333
CMD ["node", "--import", "tsx", "src/server.ts"]
