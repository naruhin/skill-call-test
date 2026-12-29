# The dependencies of http-server for the checks. No agent sees this image.
FROM node:22-bookworm-slim
COPY package.json package-lock.json /
RUN npm ci --prefix / --no-audit --no-fund && npm install --prefix /opt/check-tools --no-audit --no-fund @balena/dockerignore@1.0.2
