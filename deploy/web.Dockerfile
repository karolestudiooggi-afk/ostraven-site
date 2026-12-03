# 1) compila o site com o Vite
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js .env.production ./
COPY jogar ./jogar
COPY src ./src
COPY public ./public
RUN npm run build

# 2) serve só o resultado com o Nginx
FROM nginx:1.27-alpine
COPY deploy/nginx-docker.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
