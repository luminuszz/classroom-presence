# Development stage
FROM oven/bun:latest AS dev

WORKDIR /app
COPY . .
RUN bun install

CMD ["bun", "run", "src/index.ts"]

# Production stage
FROM oven/bun:latest AS prod

WORKDIR /app

COPY . .

RUN bun install --production

RUN bun run build

CMD ["./server"]
