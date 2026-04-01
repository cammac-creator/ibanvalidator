FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src/ ./src/
RUN npx tsc
RUN node dist/db/seed.js || true

FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY --from=builder /app/dist/ ./dist/
COPY --from=builder /app/data/ ./data/
COPY src/db/bic_data.json ./src/db/bic_data.json
EXPOSE 3000
ENV NODE_ENV=production
CMD ["node", "dist/index.js"]
