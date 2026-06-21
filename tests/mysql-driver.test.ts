import mysql from 'mysql2'
import MySQLDriver from '../src/mysql-driver'
import { ORMHelpers } from 'orange-dragonfly-orm'

jest.mock('mysql2')

const mockedMySQL = mysql as jest.Mocked<typeof mysql>

function makeFakeConnection(overrides: Partial<{
  connect: jest.Mock
  destroy: jest.Mock
  end: jest.Mock
  on: jest.Mock
  state: string
}> = {}) {
  return {
    connect: overrides.connect ?? jest.fn((cb: (err: Error | null) => void) => cb(null)),
    destroy: overrides.destroy ?? jest.fn(),
    end: overrides.end ?? jest.fn((cb?: (err: Error | null) => void) => cb?.(null)),
    on: overrides.on ?? jest.fn(),
    state: overrides.state ?? 'authenticated',
  }
}

beforeEach(() => {
  jest.resetAllMocks()
})

afterEach(async() => {
  ORMHelpers.RESERVED_WORDS = []
  ORMHelpers.ESCAPE_CHAR = ''
  ORMHelpers.FULL_TEXT_CLAUSE_FN = null
})

// --- instantiation ---

test('mysql-driver-instantiation', () => {
  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  expect(driver).toBeInstanceOf(MySQLDriver)
  expect(driver.connection).toBeNull()
})

// --- isConnected ---

test('mysql-driver-is-not-connected-when-no-connection', async() => {
  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  expect(await driver.isConnected()).toBe(false)
})

test('mysql-driver-is-connected-true-after-successful-connect', async() => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await driver.connect()
  expect(await driver.isConnected()).toBe(true)
  expect(driver.connection).not.toBeNull()
})

test('mysql-driver-is-connected-false-after-connection-set-to-null', async() => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await driver.connect()
  driver.connection = null
  expect(await driver.isConnected()).toBe(false)
})

// --- config validation ---

test('mysql-driver-connect-rejects-when-host-missing', async() => {
  const driver = new MySQLDriver({ user: 'root', database: 'test' })
  await expect(driver.connect()).rejects.toThrow('config.host')
})

test('mysql-driver-connect-rejects-when-user-missing', async() => {
  const driver = new MySQLDriver({ host: 'localhost', database: 'test' })
  await expect(driver.connect()).rejects.toThrow('config.user')
})

test('mysql-driver-connect-rejects-when-database-missing', async() => {
  const driver = new MySQLDriver({ host: 'localhost', user: 'root' })
  await expect(driver.connect()).rejects.toThrow('config.database')
})

// --- connect ---

test('mysql-driver-connect-rejects-on-connection-error', async() => {
  const fakeConn = makeFakeConnection({
    connect: jest.fn((cb: (err: Error | null) => void) => cb(new Error('ECONNREFUSED'))),
  })
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await expect(driver.connect()).rejects.toThrow('ECONNREFUSED')
  expect(driver.connection).toBeNull()
})

test('mysql-driver-connect-configures-orm-helpers', async() => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await driver.connect()
  expect(ORMHelpers.ESCAPE_CHAR).toBe('`')
  expect(ORMHelpers.RESERVED_WORDS.length).toBeGreaterThan(0)
  expect(ORMHelpers.FULL_TEXT_CLAUSE_FN).not.toBeNull()
})

test('mysql-driver-connect-uses-charset-when-provided', async() => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test', charset: 'utf8mb4' })
  await driver.connect()

  expect(mockedMySQL.createConnection).toHaveBeenCalledWith(
    expect.objectContaining({ charset: 'utf8mb4' }),
  )
})

test('mysql-driver-connect-uses-default-port-3306-when-port-omitted', async() => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await driver.connect()

  expect(mockedMySQL.createConnection).toHaveBeenCalledWith(
    expect.objectContaining({ port: 3306 }),
  )
})

test('mysql-driver-connect-passes-ssl-object-when-provided', async() => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const sslOpts = { rejectUnauthorized: true }
  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test', ssl: sslOpts })
  await driver.connect()

  expect(mockedMySQL.createConnection).toHaveBeenCalledWith(
    expect.objectContaining({ ssl: sslOpts }),
  )
})

test('mysql-driver-connect-passes-empty-ssl-object-when-ssl-is-true', async() => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test', ssl: true })
  await driver.connect()

  expect(mockedMySQL.createConnection).toHaveBeenCalledWith(
    expect.objectContaining({ ssl: {} }),
  )
})

// --- disconnect ---

test('mysql-driver-disconnect-when-not-connected-resets-helpers', async() => {
  ORMHelpers.RESERVED_WORDS = ['SELECT']
  ORMHelpers.ESCAPE_CHAR = '`'
  ORMHelpers.FULL_TEXT_CLAUSE_FN = (op, a, b) => `${op}(${a}) AGAINST (${b})`

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await driver.disconnect()

  expect(ORMHelpers.RESERVED_WORDS).toEqual([])
  expect(ORMHelpers.ESCAPE_CHAR).toBe('')
  expect(ORMHelpers.FULL_TEXT_CLAUSE_FN).toBeNull()
})

test('mysql-driver-disconnect-when-not-connected-does-not-throw', async() => {
  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await expect(driver.disconnect()).resolves.toBeUndefined()
})

test('mysql-driver-non-graceful-disconnect-calls-destroy', async() => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await driver.connect()
  await driver.disconnect()

  expect(fakeConn.destroy).toHaveBeenCalled()
  expect(fakeConn.end).not.toHaveBeenCalled()
})

test('mysql-driver-graceful-disconnect-calls-end', async() => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await driver.connect()
  await driver.disconnect(true)

  expect(fakeConn.end).toHaveBeenCalled()
  expect(fakeConn.destroy).not.toHaveBeenCalled()
})

test('mysql-driver-disconnect-ignores-destroy-error', async() => {
  const fakeConn = makeFakeConnection({
    destroy: jest.fn(() => { throw new Error('destroy failed') }),
  })
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await driver.connect()
  await expect(driver.disconnect()).resolves.toBeUndefined()
  expect(driver.connection).toBeNull()
})

test('mysql-driver-disconnect-ignores-end-error', async() => {
  const fakeConn = makeFakeConnection({
    end: jest.fn(() => { throw new Error('end failed') }),
  })
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await driver.connect()
  await expect(driver.disconnect(true)).resolves.toBeUndefined()
  expect(driver.connection).toBeNull()
})

test('mysql-driver-disconnect-sets-connection-null', async() => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })
  await driver.connect()
  await driver.disconnect()
  expect(driver.connection).toBeNull()
  expect(await driver.isConnected()).toBe(false)
})

// --- reconnect ---

test('mysql-driver-can-reconnect-after-disconnect', async() => {
  const fakeConn1 = makeFakeConnection()
  const fakeConn2 = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn()
    .mockReturnValueOnce(fakeConn1)
    .mockReturnValueOnce(fakeConn2)

  const driver = new MySQLDriver({ host: 'localhost', user: 'root', database: 'test' })

  await driver.connect()
  expect(await driver.isConnected()).toBe(true)

  await driver.disconnect()
  expect(await driver.isConnected()).toBe(false)
  expect(driver.connection).toBeNull()

  await driver.connect()
  expect(await driver.isConnected()).toBe(true)
  expect(driver.connection).not.toBeNull()
  expect(mockedMySQL.createConnection).toHaveBeenCalledTimes(2)
})
