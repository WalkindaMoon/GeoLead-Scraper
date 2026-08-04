# Separate image from the web app — this is the only place Chromium lives.
FROM mcr.microsoft.com/playwright:v1.48.0-jammy AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install

FROM deps AS builder
COPY . .
RUN npm run build

FROM mcr.microsoft.com/playwright:v1.48.0-jammy AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/dist ./dist
COPY --from=deps /app/node_modules ./node_modules
CMD ["node", "dist/index.js"]
