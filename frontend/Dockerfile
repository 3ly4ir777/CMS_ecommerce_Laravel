FROM docker.io/library/node:24-bookworm-slim AS build

WORKDIR /app
RUN npm install --global pnpm@12.11.2
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
ARG PUBLIC_API_URL=http://localhost:8000/api
ENV PUBLIC_API_URL=${PUBLIC_API_URL}
RUN pnpm build

FROM docker.io/library/nginx:alpine
COPY --from=build /app/dist/ /usr/share/nginx/html/
