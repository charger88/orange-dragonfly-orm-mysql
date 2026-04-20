import type { Connection, ConnectionOptions } from 'mysql2'
import type { DBConfig, DBConnection } from 'orange-dragonfly-orm'

export type MySQLDriverConfig = DBConfig & {
  host?: string
  port?: number
  user?: string
  password?: string
  database?: string
  charset?: string
  connect_timeout?: number
  ssl?: boolean | NonNullable<ConnectionOptions['ssl']>
  pool?: boolean | { connectionLimit?: number; queueLimit?: number }
}

export type DriverConnection = DBConnection & {
  connect(callback: (err: Error | null) => void): void
  destroy(): void
  end(callback?: (err: Error | null) => void): void
  state: Connection['state']
}
