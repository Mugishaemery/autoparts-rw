# Backend image (Railway builds this). Two stages: build tools only in the first one.
FROM node:20-bookworm-slim AS deps
WORKDIR /app
# bcrypt can need these tools if no prebuilt file is available
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
# "npm ci" is used when package-lock.json exists (run "npm install" once on your computer and commit the lock file)
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

FROM node:20-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package*.json ./
COPY src ./src
USER node
EXPOSE 5000
CMD ["node", "src/server.js"]
