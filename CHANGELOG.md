# Changelog

All notable changes to this project will be documented in this file.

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
