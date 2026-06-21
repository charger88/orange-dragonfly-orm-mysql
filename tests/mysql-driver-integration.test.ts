import MySQLDriver from '../src/mysql-driver'
import { AbstractQuery, ORMHelpers } from 'orange-dragonfly-orm'
import config from '../test-config.json'

let driver: MySQLDriver

beforeEach(async() => {
  driver = new MySQLDriver(config)
  await driver.connect()
})

afterEach(async() => {
  await driver.disconnect()
})

test('mysql-driver-connects', async() => {
  expect(driver.connection).not.toBeNull()
  expect(await driver.isConnected()).toBe(true)
})

test('mysql-driver-sets-helpers-on-connect', () => {
  expect(ORMHelpers.ESCAPE_CHAR).toBe('`')
  expect(ORMHelpers.RESERVED_WORDS.length).toBeGreaterThan(0)
  expect(ORMHelpers.FULL_TEXT_CLAUSE_FN).not.toBeNull()
})

test('mysql-driver-fulltext-clause-fn-format', () => {
  const fn = ORMHelpers.FULL_TEXT_CLAUSE_FN!
  expect(fn('MATCH', 'users.bio', '?')).toBe('MATCH(users.bio) AGAINST (?)')
  expect(fn('NOT MATCH', 'users.bio', '?')).toBe('NOT MATCH(users.bio) AGAINST (?)')
})

test('mysql-driver-can-run-query', async() => {
  const result = await driver.q('SELECT 1 AS val') as Array<{ val: number }>
  expect(result[0].val).toBe(1)
})

test('mysql-driver-resets-helpers-on-disconnect', async() => {
  await driver.disconnect()
  expect(ORMHelpers.ESCAPE_CHAR).toBe('')
  expect(ORMHelpers.RESERVED_WORDS).toEqual([])
  expect(ORMHelpers.FULL_TEXT_CLAUSE_FN).toBeNull()
})

test('mysql-driver-is-not-connected-after-disconnect', async() => {
  await driver.disconnect()
  expect(await driver.isConnected()).toBe(false)
  expect(driver.connection).toBeNull()
})

test('mysql-driver-transaction-commits', async() => {
  const result = await driver.transaction(async() => {
    return await driver.q('SELECT 2 AS val') as Array<{ val: number }>
  })
  expect((result as Array<{ val: number }>)[0].val).toBe(2)
})

test('mysql-driver-transaction-rolls-back-on-error', async() => {
  await expect(
    driver.transaction(async() => {
      throw new Error('intentional rollback')
    }),
  ).rejects.toThrow('intentional rollback')
  expect(await driver.isConnected()).toBe(true)
})

test('mysql-driver-reconnects-after-releaseDB', async() => {
  AbstractQuery.registerDB(driver)
  await AbstractQuery.releaseDB()

  expect(await driver.isConnected()).toBe(false)
  expect(driver.connection).toBeNull()

  await driver.connect()
  expect(await driver.isConnected()).toBe(true)

  const result = await driver.q('SELECT 1 AS val') as Array<{ val: number }>
  expect(result[0].val).toBe(1)
})
