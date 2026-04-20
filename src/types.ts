import type { Connection } from 'mysql2'
import type { DBConfig, DBConnection } from 'orange-dragonfly-orm'

export type MySQLDriverConfig = DBConfig & {
  host?: string
  port?: number
  user?: string
  password?: string
  database?: string
  charset?: string
  connect_timeout?: number
}

export type DriverConnection = DBConnection & {
  connect(callback: (err: Error | null) => void): void
  destroy(): void
  state: Connection['state']
}
