import mysql, { type ConnectionOptions } from 'mysql2'
import { AbstractDB, ORMHelpers } from 'orange-dragonfly-orm'
import RESERVED_WORDS from '../reserved.json'
import type { MySQLDriverConfig, DriverConnection } from './types'

class MySQLDriver extends AbstractDB {
  constructor(config: MySQLDriverConfig) {
    super(config)
  }

  override connect(): Promise<DriverConnection> {
    return new Promise((resolve, reject) => {
      const config = this.config as MySQLDriverConfig

      ORMHelpers.RESERVED_WORDS = RESERVED_WORDS as string[]
      ORMHelpers.ESCAPE_CHAR = '`'
      ORMHelpers.FULL_TEXT_CLAUSE_FN = (operator, a, b) => `${operator}(${a}) AGAINST (${b})`

      const connectionConfig: ConnectionOptions = {
        host: config.host,
        port: config.port ?? 3306,
        user: config.user,
        password: config.password,
        database: config.database,
        connectTimeout: config.connect_timeout ?? 5000,
      }
      if (config.charset) {
        connectionConfig.charset = config.charset
      }

      const connection = mysql.createConnection(connectionConfig) as unknown as DriverConnection

      connection.connect(err => {
        if (err) {
          this.connection = null
          reject(err)
        } else {
          this.connection = connection
          resolve(connection)
        }
      })
    })
  }

  override async isConnected(): Promise<boolean> {
    const connection = this.connection as DriverConnection | null
    return !!connection && connection.state !== 'disconnected'
  }

  override async disconnect(): Promise<void> {
    const connection = this.connection as DriverConnection | null
    if (connection) {
      try {
        connection.destroy()
      } catch {
        // ignore cleanup errors
      } finally {
        this.connection = null
      }
    }
    ORMHelpers.RESERVED_WORDS = []
    ORMHelpers.ESCAPE_CHAR = ''
    ORMHelpers.FULL_TEXT_CLAUSE_FN = null
  }
}

export default MySQLDriver
