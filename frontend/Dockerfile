FROM node:22-alpine AS build
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY contracts/ /src/contracts/
COPY frontend/ ./
ENV VITE_MOCK=0
RUN npm run build

FROM nginx:stable-alpine
COPY nginx/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /src/frontend/dist/ /srv/www/
USER nginx
ENTRYPOINT ["nginx", "-g", "daemon off;"]
