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
# package.json's "type":"module" is what tells Node to treat dist/index.js's
# compiled `import` syntax as ESM instead of CommonJS -- without this file
# present, Node defaults to CJS and crashes on the first import statement.
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/dist ./dist
COPY --from=deps /app/node_modules ./node_modules
CMD ["node", "dist/index.js"]
