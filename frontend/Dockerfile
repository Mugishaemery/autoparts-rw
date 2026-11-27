# Frontend image: stage 1 builds the React app, stage 2 serves it with nginx.
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY . .
# VITE_API_URL is baked into the JavaScript at build time. "/api" = same website address (nginx forwards it to the backend).
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:1.27-alpine
# The official nginx image fills ${PORT}, ${BACKEND_URL}, ${AI_HEALTH_URL} in this template when the container starts
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY security-headers.conf /etc/nginx/security-headers.conf
COPY docker-entrypoint.d/15-resolver.sh /docker-entrypoint.d/15-resolver.sh
RUN chmod +x /docker-entrypoint.d/15-resolver.sh
COPY --from=build /app/dist /usr/share/nginx/html
ENV PORT=8080
ENV NGINX_ENVSUBST_FILTER="PORT|BACKEND_URL|AI_HEALTH_URL"
EXPOSE 8080
