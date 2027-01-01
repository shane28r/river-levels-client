# The client's image: the built site, served by nginx. How to build and run it is in the README,
# under "Docker image".

# --- Build: install the locked dependencies, then build the site into /app/dist.
FROM node:22-trixie-slim AS build

WORKDIR /app

# Dependencies first, so that a change to the code alone reuses this layer.
# `npm ci` fails the build if package-lock.json is out of date.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Vite fixes the API's address when it builds. A path with no host means "wherever this page came
# from", so the same image works on any server. nginx passes those requests on to the API.
ENV VITE_API_URL=/api/v1/

# Only the build: CI type checks in its own job. Files keep the permissions they had on the machine
# that built the image, so make sure nginx can read them all.
RUN npx vite build && chmod -R a+rX dist

# --- Run: only nginx and the finished site. No Node.js, source code or tests.
# This is nginx's own image set up to run as an ordinary user instead of root.
FROM nginxinc/nginx-unprivileged:stable-alpine-slim

# When the container starts, the base image fills in the ${...} settings in this file. The second
# setting tells it to find the container's DNS server too, which nginx needs to look up the API.
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
ENV API_ORIGIN=http://api:8000 \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

# Last, so that a new version doesn't rebuild the layers above.
ARG BUILD_VERSION="local"
ARG COMMIT=""
ENV RIVER_LEVELS_BUILD_VERSION=$BUILD_VERSION
LABEL org.opencontainers.image.version=$BUILD_VERSION \
      org.opencontainers.image.revision=$COMMIT \
      org.opencontainers.image.source="https://github.com/shane28r/river-levels-client"
