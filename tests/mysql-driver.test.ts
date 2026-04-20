import mysql from 'mysql2'
import MySQLDriver from '../src/mysql-driver'
import { ORMHelpers } from 'orange-dragonfly-orm'

jest.mock('mysql2')

const mockedMySQL = mysql as jest.Mocked<typeof mysql>

function makeFakeConnection(overrides: Partial<{ connect: jest.Mock; destroy: jest.Mock; state: string }> = {}) {
  return {
    connect: overrides.connect ?? jest.fn((cb: (err: Error | null) => void) => cb(null)),
    destroy: overrides.destroy ?? jest.fn(),
    state: overrides.state ?? 'authenticated',
  }
}

beforeEach(() => {
  jest.resetAllMocks()
})

afterEach(async () => {
  ORMHelpers.RESERVED_WORDS = []
  ORMHelpers.ESCAPE_CHAR = ''
  ORMHelpers.FULL_TEXT_CLAUSE_FN = null
})

test('mysql-driver-instantiation', () => {
  const driver = new MySQLDriver({ host: 'localhost', database: 'test' })
  expect(driver).toBeInstanceOf(MySQLDriver)
  expect(driver.connection).toBeNull()
})

test('mysql-driver-is-not-connected-when-no-connection', async () => {
  const driver = new MySQLDriver({ host: 'localhost', database: 'test' })
  expect(await driver.isConnected()).toBe(false)
})

test('mysql-driver-disconnect-when-not-connected-resets-helpers', async () => {
  ORMHelpers.RESERVED_WORDS = ['SELECT']
  ORMHelpers.ESCAPE_CHAR = '`'
  ORMHelpers.FULL_TEXT_CLAUSE_FN = (op, a, b) => `${op}(${a}) AGAINST (${b})`

  const driver = new MySQLDriver({ host: 'localhost', database: 'test' })
  await driver.disconnect()

  expect(ORMHelpers.RESERVED_WORDS).toEqual([])
  expect(ORMHelpers.ESCAPE_CHAR).toBe('')
  expect(ORMHelpers.FULL_TEXT_CLAUSE_FN).toBeNull()
})

test('mysql-driver-disconnect-when-not-connected-does-not-throw', async () => {
  const driver = new MySQLDriver({ host: 'localhost', database: 'test' })
  await expect(driver.disconnect()).resolves.toBeUndefined()
})

test('mysql-driver-connect-rejects-on-connection-error', async () => {
  const fakeConn = makeFakeConnection({
    connect: jest.fn((cb: (err: Error | null) => void) => cb(new Error('ECONNREFUSED'))),
  })
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', database: 'test' })
  await expect(driver.connect()).rejects.toThrow('ECONNREFUSED')
  expect(driver.connection).toBeNull()
})

test('mysql-driver-connect-uses-charset-when-provided', async () => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', database: 'test', charset: 'utf8mb4' })
  await driver.connect()

  expect(mockedMySQL.createConnection).toHaveBeenCalledWith(
    expect.objectContaining({ charset: 'utf8mb4' })
  )
})

test('mysql-driver-connect-uses-default-port-3306-when-port-omitted', async () => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', database: 'test' })
  await driver.connect()

  expect(mockedMySQL.createConnection).toHaveBeenCalledWith(
    expect.objectContaining({ port: 3306 })
  )
})

test('mysql-driver-disconnect-ignores-destroy-error', async () => {
  const fakeConn = makeFakeConnection({
    destroy: jest.fn(() => { throw new Error('destroy failed') }),
  })
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', database: 'test' })
  await driver.connect()
  await expect(driver.disconnect()).resolves.toBeUndefined()
  expect(driver.connection).toBeNull()
})

test('mysql-driver-is-connected-false-after-connection-set-to-null', async () => {
  const fakeConn = makeFakeConnection()
  mockedMySQL.createConnection = jest.fn().mockReturnValue(fakeConn)

  const driver = new MySQLDriver({ host: 'localhost', database: 'test' })
  await driver.connect()
  driver.connection = null
  expect(await driver.isConnected()).toBe(false)
})
