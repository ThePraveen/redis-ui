# Redis UI

A lightweight, self-hosted web UI for Redis — inspired by [RedisInsight](https://github.com/redis/RedisInsight).

Built with Next.js, Tailwind CSS, and [ioredis](https://github.com/redis/ioredis).

![Dark theme, three-panel layout: connections, key browser, value viewer](https://img.shields.io/badge/status-alpha-orange)

## Features

- **Multiple connections** — connect to several Redis instances simultaneously
- **Key browser** — SCAN-based pagination with pattern filtering (e.g. `user:*`)
- **All data types** — view and edit string, list, hash, set, sorted set, and stream keys
- **Key management** — create, rename, delete keys and set TTL
- **Built-in CLI** — execute raw Redis commands with history navigation
- **Server info** — memory usage, connected clients, ops/sec, and full `INFO` output
- **Dark theme** — easy on the eyes during late-night debugging sessions

## Quick start

```bash
# Clone
git clone git@github.com:ThePraveen/redis-ui.git
cd redis-ui

# Install and run
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and add a connection (defaults to `127.0.0.1:6379`).

## Requirements

- Node.js 18+
- A running Redis instance

## Project structure

```
app/
  api/connections/          # Connection CRUD
  api/connections/[id]/
    keys/route.ts           # SCAN keys, create keys
    key/route.ts            # Get/edit/delete a single key
    command/route.ts        # Raw command execution
    info/route.ts           # Server INFO
  page.tsx                  # Main SPA page
components/                 # React client components
lib/
  redis.ts                  # ioredis connection manager (singleton)
  format.ts                 # TTL/byte formatting helpers
```

## Configuration

All connections are managed in-browser — no config files needed. Connection state is held in server memory (not persisted across restarts).

TLS connections are supported via the "Use TLS" checkbox in the connection form.

## Development

```bash
npm run dev     # Start dev server with hot reload
npm run build   # Production build
npm start       # Start production server
```

## License

MIT
