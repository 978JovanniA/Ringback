FROM node:22-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY prisma ./prisma
ENV DATABASE_URL="file:/data/ringback.db"
RUN npm ci

COPY . .

# Generate the client. The real database file is created at startup on the volume.
ENV DATABASE_URL="file:/data/ringback.db"
RUN npx prisma generate && npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "run", "start:railway"]
