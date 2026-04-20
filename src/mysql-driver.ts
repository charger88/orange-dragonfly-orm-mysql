import mysql, { type ConnectionOptions, type PoolOptions, type Pool } from 'mysql2'
import { AbstractDB, ORMHelpers } from 'orange-dragonfly-orm'
import RESERVED_WORDS from '../reserved.json'
import type { MySQLDriverConfig, DriverConnection } from './types'

class MySQLDriver extends AbstractDB {
  private _pool: Pool | null = null

  constructor(config: MySQLDriverConfig) {
    super(config)
  }

  private _validateConfig(config: MySQLDriverConfig): void {
    if (!config.host) throw new Error('MySQLDriver: config.host is required')
    if (!config.user) throw new Error('MySQLDriver: config.user is required')
    if (!config.database) throw new Error('MySQLDriver: config.database is required')
  }

  private _buildBaseConfig(config: MySQLDriverConfig): ConnectionOptions {
    const base: ConnectionOptions = {
      host: config.host,
      port: config.port ?? 3306,
      user: config.user,
      password: config.password,
      database: config.database,
      connectTimeout: config.connect_timeout ?? 5000,
    }
    if (config.charset) {
      base.charset = config.charset
    }
    if (config.ssl) {
      base.ssl = config.ssl === true ? {} : config.ssl as ConnectionOptions['ssl']
    }
    return base
  }

  override connect(): Promise<DriverConnection> {
    return new Promise((resolve, reject) => {
      const config = this.config as MySQLDriverConfig

      try {
        this._validateConfig(config)
      } catch (err) {
        reject(err)
        return
      }

      ORMHelpers.RESERVED_WORDS = RESERVED_WORDS as string[]
      ORMHelpers.ESCAPE_CHAR = '`'
      ORMHelpers.FULL_TEXT_CLAUSE_FN = (operator, a, b) => `${operator}(${a}) AGAINST (${b})`

      const base = this._buildBaseConfig(config)

      if (config.pool) {
        const poolOpts: PoolOptions = {
          ...base,
          ...(typeof config.pool === 'object' ? config.pool : {}),
        }
        this._pool = mysql.createPool(poolOpts)
        const poolConn = this._pool as unknown as DriverConnection
        this.connection = poolConn
        resolve(poolConn)
      } else {
        const connection = mysql.createConnection(base) as unknown as DriverConnection
        connection.connect(err => {
          if (err) {
            this.connection = null
            reject(err)
          } else {
            this.connection = connection
            resolve(connection)
          }
        })
      }
    })
  }

  override async isConnected(): Promise<boolean> {
    if (this._pool) return true
    const connection = this.connection as DriverConnection | null
    return !!connection && connection.state !== 'disconnected'
  }

  override async disconnect(graceful = false): Promise<void> {
    if (this._pool) {
      this.connection = null
      const pool = this._pool
      this._pool = null
      await new Promise<void>(resolve => pool.end(() => resolve()))
    } else {
      const connection = this.connection as DriverConnection | null
      if (connection) {
        await new Promise<void>(resolve => {
          try {
            if (graceful) {
              connection.end(() => resolve())
            } else {
              connection.destroy()
              resolve()
            }
          } catch {
            resolve()
          }
        })
        this.connection = null
      }
    }
    ORMHelpers.RESERVED_WORDS = []
    ORMHelpers.ESCAPE_CHAR = ''
    ORMHelpers.FULL_TEXT_CLAUSE_FN = null
  }
}

export default MySQLDriver
