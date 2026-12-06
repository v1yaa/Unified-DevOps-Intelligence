# Root Dockerfile — builds backend only (whole-app single container variant)
FROM node:18-alpine

RUN apk add --no-cache curl

WORKDIR /app

COPY backend/package*.json ./
RUN npm ci --only=production

COPY backend/ .

RUN mkdir -p logs && \
    addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

USER nodejs
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:5000/health || exit 1
CMD ["node", "server.js"]
