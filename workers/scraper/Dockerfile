# Separate image from the web app — this is the only place Chromium lives.
# Must match the exact "playwright" npm version pinned in package.json --
# Playwright's browser binaries are version-locked to the npm package, and
# this base image only ships binaries for the tag in its name. A caret range
# in package.json here was the actual cause of a live deploy failure
# ("browserType.launch: Executable doesn't exist") when npm resolved a newer
# playwright than this image's bundled browsers.
FROM mcr.microsoft.com/playwright:v1.62.1-jammy AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install

FROM deps AS builder
COPY . .
RUN npm run build

FROM mcr.microsoft.com/playwright:v1.62.1-jammy AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/dist ./dist
COPY --from=deps /app/node_modules ./node_modules
CMD ["node", "dist/index.js"]
