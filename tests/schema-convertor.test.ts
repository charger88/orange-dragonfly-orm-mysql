import { SchemaConvertor, type SchemaModel } from '../src/schema-convertor'

function makeModel(overrides: Partial<SchemaModel> = {}): SchemaModel {
  return {
    table: 'users',
    idKey: 'id',
    validationRules: {
      id: { type: 'integer', min: 1 },
    },
    ...overrides,
  }
}

// --- field type mapping ---

test('schema-to-mysql-boolean-field', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, active: { type: 'boolean' } } })])
  expect(sql).toContain('`active` TINYINT UNSIGNED NOT NULL')
})

test('schema-to-mysql-integer-no-max-signed', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, count: { type: 'integer' } } })])
  expect(sql).toContain('`count` INT NOT NULL')
})

test('schema-to-mysql-integer-no-max-unsigned', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, count: { type: 'integer', min: 0 } } })])
  expect(sql).toContain('`count` INT UNSIGNED NOT NULL')
})

test('schema-to-mysql-integer-tinyint-signed', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, score: { type: 'integer', max: 100 } } })])
  expect(sql).toContain('`score` TINYINT NOT NULL')
})

test('schema-to-mysql-integer-tinyint-unsigned', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, score: { type: 'integer', min: 0, max: 200 } } })])
  expect(sql).toContain('`score` TINYINT UNSIGNED NOT NULL')
})

test('schema-to-mysql-integer-smallint-signed', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, n: { type: 'integer', max: 1000 } } })])
  expect(sql).toContain('`n` SMALLINT NOT NULL')
})

test('schema-to-mysql-integer-smallint-unsigned', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, n: { type: 'integer', min: 0, max: 1000 } } })])
  expect(sql).toContain('`n` SMALLINT UNSIGNED NOT NULL')
})

test('schema-to-mysql-integer-bigint-signed', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, big: { type: 'integer', max: 3000000000 } } })])
  expect(sql).toContain('`big` BIGINT NOT NULL')
})

test('schema-to-mysql-integer-bigint-unsigned', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, big: { type: 'integer', min: 0, max: 5000000000 } } })])
  expect(sql).toContain('`big` BIGINT UNSIGNED NOT NULL')
})

test('schema-to-mysql-integer-int-signed', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, n: { type: 'integer', max: 1000000 } } })])
  expect(sql).toContain('`n` INT NOT NULL')
})

test('schema-to-mysql-integer-int-unsigned', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, n: { type: 'integer', min: 0, max: 1000000 } } })])
  expect(sql).toContain('`n` INT UNSIGNED NOT NULL')
})

test('schema-to-mysql-string-text-no-max', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, bio: { type: 'string' } } })])
  expect(sql).toContain('`bio` TEXT NOT NULL')
})

test('schema-to-mysql-string-varchar', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, name: { type: 'string', max: 255 } } })])
  expect(sql).toContain('`name` VARCHAR(255) NOT NULL')
})

test('schema-to-mysql-string-char-when-min-equals-max', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, code: { type: 'string', min: 3, max: 3 } } })])
  expect(sql).toContain('`code` CHAR(3) NOT NULL')
})

test('schema-to-mysql-number-double', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, price: { type: 'number' } } })])
  expect(sql).toContain('`price` DOUBLE NOT NULL')
})

test('schema-to-mysql-array-json', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, tags: { type: 'array' } } })])
  expect(sql).toContain('`tags` JSON NOT NULL')
})

test('schema-to-mysql-object-json', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, meta: { type: 'object' } } })])
  expect(sql).toContain('`meta` JSON NOT NULL')
})

test('schema-to-mysql-type-as-array', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, val: { type: ['integer', 'null'] } } })])
  expect(sql).toContain('`val` INT DEFAULT NULL')
})

// --- nullability and defaults ---

test('schema-to-mysql-not-null-when-type-excludes-null', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, name: { type: 'string', max: 100 } } })])
  expect(sql).toContain('NOT NULL')
})

test('schema-to-mysql-no-not-null-when-type-includes-null', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, name: { type: ['string', 'null'], max: 100 } } })])
  expect(sql).toContain('`name` VARCHAR(100) DEFAULT NULL')
})

test('schema-to-mysql-default-null', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, name: { type: 'string', max: 100, default: null } } })])
  expect(sql).toContain('DEFAULT NULL')
})

test('schema-to-mysql-default-boolean-true', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, active: { type: 'boolean', default: true } } })])
  expect(sql).toContain('DEFAULT 1')
})

test('schema-to-mysql-default-boolean-false', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, active: { type: 'boolean', default: false } } })])
  expect(sql).toContain('DEFAULT 0')
})

test('schema-to-mysql-default-string-value', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, status: { type: 'string', max: 20, default: 'active' } } })])
  expect(sql).toContain("DEFAULT 'active'")
})

test('schema-to-mysql-default-string-value-escapes-single-quotes', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, label: { type: 'string', max: 50, default: "it's fine" } } })])
  expect(sql).toContain("DEFAULT 'it''s fine'")
})

test('schema-to-mysql-default-integer-value-unquoted', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, count: { type: 'integer', default: 0 } } })])
  expect(sql).toContain('DEFAULT 0')
  expect(sql).not.toContain("DEFAULT '0'")
})

test('schema-to-mysql-default-number-value-unquoted', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, ratio: { type: 'number', default: 1.5 } } })])
  expect(sql).toContain('DEFAULT 1.5')
  expect(sql).not.toContain("DEFAULT '1.5'")
})

// --- primary key ---

test('schema-to-mysql-auto-increment-on-id-key', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel()])
  expect(sql).toContain('`id` INT')
  expect(sql).toContain('AUTO_INCREMENT')
  expect(sql).toContain('PRIMARY KEY (`id`)')
})

test('schema-to-mysql-auto-increment-only-on-id-key-field', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, other_id: { type: 'integer', min: 1 } } })])
  expect(sql.match(/AUTO_INCREMENT/g)).toHaveLength(1)
})

// --- table SQL structure ---

test('schema-to-mysql-convert-returns-array', () => {
  const converter = new SchemaConvertor()
  const result = converter.convert([makeModel()])
  expect(Array.isArray(result)).toBe(true)
  expect(result).toHaveLength(1)
})

test('schema-to-mysql-create-table-wraps-fields', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel()])
  expect(sql).toMatch(/^CREATE TABLE `users` \(/)
  expect(sql).toContain('PRIMARY KEY (`id`)')
  expect(sql).toMatch(/\);$/)
})

test('schema-to-mysql-multiline-by-default', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, name: { type: 'string', max: 100 } } })])
  expect(sql).toContain('\n\t')
})

test('schema-to-mysql-one-line-flag', () => {
  const converter = new SchemaConvertor(false, true)
  const [sql] = converter.convert([makeModel({ validationRules: { id: { type: 'integer', min: 1 }, name: { type: 'string', max: 100 } } })])
  expect(sql).not.toContain(',\n\t')
  expect(sql).not.toContain('\n\t' + 'PRIMARY KEY')
  expect(sql).toContain(', ')
})

test('schema-to-mysql-comments-flag', () => {
  const converter = new SchemaConvertor(true)
  const [sql] = converter.convert([makeModel()])
  expect(sql).toMatch(/^# Create table "users"/)
})

test('schema-to-mysql-no-comments-by-default', () => {
  const converter = new SchemaConvertor()
  const [sql] = converter.convert([makeModel()])
  expect(sql).not.toContain('#')
})

test('schema-to-mysql-convert-multiple-models', () => {
  const converter = new SchemaConvertor()
  const result = converter.convert([
    makeModel({ table: 'users', idKey: 'id', validationRules: { id: { type: 'integer', min: 1 } } }),
    makeModel({ table: 'posts', idKey: 'id', validationRules: { id: { type: 'integer', min: 1 } } }),
  ])
  expect(result).toHaveLength(2)
  expect(result[0]).toContain('CREATE TABLE `users`')
  expect(result[1]).toContain('CREATE TABLE `posts`')
})

// --- drop ---

test('schema-to-mysql-drop-single-model', () => {
  const converter = new SchemaConvertor()
  const result = converter.drop([makeModel()])
  expect(result).toEqual(['DROP TABLE IF EXISTS `users`;'])
})

test('schema-to-mysql-drop-multiple-models', () => {
  const converter = new SchemaConvertor()
  const result = converter.drop([
    makeModel({ table: 'users' }),
    makeModel({ table: 'posts' }),
  ])
  expect(result).toEqual([
    'DROP TABLE IF EXISTS `users`;',
    'DROP TABLE IF EXISTS `posts`;',
  ])
})

// --- regular indexes ---

test('schema-to-mysql-regular-index-single-column', () => {
  const converter = new SchemaConvertor(false, false, true)
  const model = makeModel({ indexes: { ix_users_company_id: ['company_id'] } })
  const result = converter.convert([model])
  expect(result).toContain('CREATE INDEX `ix_users_company_id` ON `users` (`company_id`);')
})

test('schema-to-mysql-regular-index-composite', () => {
  const converter = new SchemaConvertor(false, false, true)
  const model = makeModel({ indexes: { ix_users_last_first: ['last_name', 'first_name'] } })
  const result = converter.convert([model])
  expect(result).toContain('CREATE INDEX `ix_users_last_first` ON `users` (`last_name`, `first_name`);')
})

// --- unique indexes ---

test('schema-to-mysql-unique-index-single-column', () => {
  const converter = new SchemaConvertor(false, false, true)
  const model = makeModel({ uniqueKeys: { uq_users_email: ['email'] } })
  const result = converter.convert([model])
  expect(result).toContain('CREATE UNIQUE INDEX `uq_users_email` ON `users` (`email`);')
})

test('schema-to-mysql-unique-index-composite', () => {
  const converter = new SchemaConvertor(false, false, true)
  const model = makeModel({ uniqueKeys: { uq_users_full_name: ['first_name', 'last_name'] } })
  const result = converter.convert([model])
  expect(result).toContain('CREATE UNIQUE INDEX `uq_users_full_name` ON `users` (`first_name`, `last_name`);')
})

test('schema-to-mysql-multiple-unique-indexes', () => {
  const converter = new SchemaConvertor(false, false, true)
  const model = makeModel({ uniqueKeys: { uq_users_email: ['email'], uq_users_username: ['username'] } })
  const result = converter.convert([model])
  expect(result).toContain('CREATE UNIQUE INDEX `uq_users_email` ON `users` (`email`);')
  expect(result).toContain('CREATE UNIQUE INDEX `uq_users_username` ON `users` (`username`);')
})

// --- fulltext indexes ---

test('schema-to-mysql-fulltext-index', () => {
  const converter = new SchemaConvertor(false, false, true)
  const model = makeModel({ fulltextIndexes: { ft_users_title_body: ['title', 'body'] } })
  const result = converter.convert([model])
  expect(result).toContain('CREATE FULLTEXT INDEX `ft_users_title_body` ON `users` (`title`, `body`);')
})

// --- index ordering in output ---

test('schema-to-mysql-indexes-come-after-create-table', () => {
  const converter = new SchemaConvertor(false, false, true)
  const model = makeModel({
    indexes: { ix_users_ref: ['ref_id'] },
    uniqueKeys: { uq_users_email: ['email'] },
    fulltextIndexes: { ft_users_bio: ['bio'] },
  })
  const result = converter.convert([model])
  expect(result).toHaveLength(4)
  expect(result[0]).toMatch(/^CREATE TABLE/)
  expect(result[1]).toContain('CREATE INDEX')
  expect(result[2]).toContain('CREATE UNIQUE INDEX')
  expect(result[3]).toContain('CREATE FULLTEXT INDEX')
})

test('schema-to-mysql-no-indexes-without-auto-indexes-flag', () => {
  const converter = new SchemaConvertor()
  const model = makeModel({
    uniqueKeys: { uq_users_email: ['email'] },
    fulltextIndexes: { ft_users_bio: ['bio'] },
  })
  const result = converter.convert([model])
  expect(result).toHaveLength(1)
  expect(result[0]).not.toContain('CREATE INDEX')
  expect(result[0]).not.toContain('CREATE UNIQUE INDEX')
})
