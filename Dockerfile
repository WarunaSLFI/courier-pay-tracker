# Production image: build the Next.js app, then run migrations and start it.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app ./
EXPOSE 3000
# Apply any new database migrations, then start the server.
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
