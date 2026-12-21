# שלב 1: בניית האתר (React)
FROM node:24-slim AS client
WORKDIR /src/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# שלב 2: בניית השרת (TypeScript ל-JavaScript)
FROM node:24-slim AS server
WORKDIR /src/server
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/ ./
RUN npm run build && npm prune --omit=dev

# שלב 3: הרצה. רק מה שצריך כדי להריץ, בלי כלי הבנייה
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app/server
COPY --from=server /src/server/package.json ./
COPY --from=server /src/server/node_modules ./node_modules
COPY --from=server /src/server/dist ./dist
COPY --from=client /src/client/dist /app/client/dist
# Render קובע את הפורט במשתנה PORT
CMD ["node", "dist/index.js"]
