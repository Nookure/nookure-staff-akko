FROM node:24-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN npm install -g pnpm@12.21.0
WORKDIR /app

FROM base AS dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS build-env
ARG VITE_DAIANA_HOST=wss://daiana.nookure.com
ENV VITE_DAIANA_HOST=$VITE_DAIANA_HOST
COPY . ./
COPY --from=dependencies /app/node_modules ./node_modules
RUN pnpm run build

FROM nginx:alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/40-env-config.sh /docker-entrypoint.d/40-env-config.sh
RUN chmod +x /docker-entrypoint.d/40-env-config.sh
COPY --from=build-env /app/build/client /usr/share/nginx/html
EXPOSE 80
