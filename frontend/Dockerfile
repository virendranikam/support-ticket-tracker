# Build stage: install dependencies and produce the static production build.
FROM node:24-alpine AS build
WORKDIR /app

# Copy the manifests first, so the dependency layer is reused until they change.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Runtime stage: nginx serves the static files and forwards /api to the backend.
FROM nginx:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
