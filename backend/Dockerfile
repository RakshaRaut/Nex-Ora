FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate
COPY . .
RUN npm run build

FROM build AS migration
RUN addgroup -S nexora && adduser -S nexora -G nexora
USER nexora
CMD ["npm", "run", "prisma:deploy"]

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S nexora && adduser -S nexora -G nexora
COPY --chown=nexora:nexora package*.json ./
RUN npm ci --omit=dev
COPY --from=build --chown=nexora:nexora /app/node_modules/.prisma/client ./node_modules/.prisma/client
COPY --from=build --chown=nexora:nexora /app/dist ./dist
COPY --from=build --chown=nexora:nexora /app/prisma ./prisma
USER nexora
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3000/api/v1/health/ready || exit 1
CMD ["node", "dist/main.js"]
