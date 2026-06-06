# --- Build Stage ---
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci --include=dev

COPY . .
RUN npm run build

# --- Web Server Stage ---
FROM nginx:stable-alpine
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy simple Nginx config for routing React Router routes to index.html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
