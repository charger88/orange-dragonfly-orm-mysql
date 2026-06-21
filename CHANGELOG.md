# Changelog

All notable changes to this project will be documented in this file.

## [0.8.2] - 6/21/2026

- Peer dependency update

## [0.8.1] - 6/21/2026

### Added

- TCP keep-alive enabled by default (`enableKeepAlive: true`, `keepAliveInitialDelay: 0`) so idle single connections survive network timeouts
- Single-connection mode now listens for `error` events and nulls out `this.connection` on `PROTOCOL_CONNECTION_LOST`, `ECONNRESET`, `ECONNREFUSED`, and `ETIMEDOUT`, allowing automatic reconnect on the next query
- Pool mode now attaches a no-op `error` listener to prevent unhandled-event crashes when a pooled connection drops; the pool removes broken connections internally
- Unit test: reconnect after `disconnect()` creates a fresh underlying connection
- Integration test: reconnect after `AbstractQuery.releaseDB()` returns a working connection

## [0.8.0] - 4/20/2026

### Added

- Jest test suite with unit tests (no database required) and integration tests
- Schema Convertor (it was previously implemented as the separate package)

### Changed

- Rewritten in TypeScript with full strict type checking
- Switched from `mysql` to `mysql2` driver
- Dual-format package output (ESM + CommonJS) with TypeScript declarations
- `orange-dragonfly-orm` is now a peer dependency instead of a direct dependency
- `MySQLDriverConfig` type is exported for typed configuration

## [0.7.6] - previous

- JavaScript implementation using `mysql` driver
