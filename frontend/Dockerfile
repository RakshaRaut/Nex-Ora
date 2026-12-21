FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_BASE_URL=/api/v1
ARG VITE_USE_DEMO_AUTH=false
ARG VITE_USE_DEMO_ERP_DATA=false
ARG VITE_USE_DEMO_DATA=true
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_USE_DEMO_AUTH=$VITE_USE_DEMO_AUTH \
    VITE_USE_DEMO_ERP_DATA=$VITE_USE_DEMO_ERP_DATA \
    VITE_USE_DEMO_DATA=$VITE_USE_DEMO_DATA
RUN npm run build

FROM nginx:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s \
  CMD wget -q --spider http://127.0.0.1/ || exit 1
