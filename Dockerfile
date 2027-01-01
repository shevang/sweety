# One image for the website, the Express API, the background worker and the database
# setup. docker-compose.yml runs it four times with different commands.
FROM node:22-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Where the website finds the API: the "api" service in docker-compose.yml.
ENV API_URL=http://api:4000

FROM base AS build
COPY package.json package-lock.json ./
# Install scripts only prepare the PostgreSQL and Redis that npm run dev uses.
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build

FROM base AS packages
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

FROM base
ENV NODE_ENV=production
COPY --from=packages /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY package.json next.config.ts tsconfig.json ./
COPY public ./public
# The logo and fonts for PDF reports.
COPY assets/pdf ./assets/pdf
COPY db ./db
COPY scripts ./scripts
COPY server ./server
COPY shared ./shared
USER node
EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "start"]
