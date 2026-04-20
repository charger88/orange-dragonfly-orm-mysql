import type { ODValidatorRuleSchema } from 'orange-dragonfly-validator'

type IndexType = 'asc' | 'unique' | 'fulltext'

export type SchemaModel = {
  table: string
  idKey: string
  validationRules: Record<string, ODValidatorRuleSchema>
  indexes?: Record<string, string[]>
  uniqueKeys?: Record<string, string[]>
  fulltextIndexes?: Record<string, string[]>
}

export class SchemaConvertor {
  private readonly _comments: boolean
  private readonly _oneLine: boolean
  private readonly _autoIndexes: boolean

  constructor(comments = false, oneLine = false, autoIndexes = false) {
    this._comments = comments
    this._oneLine = oneLine
    this._autoIndexes = autoIndexes
  }

  private _prepareField(model: SchemaModel, name: string): string {
    const rule = model.validationRules[name]
    const field: string[] = []
    const unsigned = Object.hasOwn(rule, 'min') && (rule.min! >= 0)
    field.push(`\`${name}\``)
    const types: string[] = rule.type
      ? (Array.isArray(rule.type) ? [...rule.type] : [rule.type])
      : []

    if (types.includes('boolean')) {
      field.push('TINYINT UNSIGNED')
    } else if (types.includes('integer')) {
      if (Object.hasOwn(rule, 'max')) {
        if ((unsigned && rule.max! <= 255) || (!unsigned && rule.max! <= 127)) {
          field.push('TINYINT')
        } else if ((unsigned && rule.max! <= 65535) || (!unsigned && rule.max! <= 32767)) {
          field.push('SMALLINT')
        } else if ((unsigned && rule.max! > 4294967295) || (!unsigned && rule.max! > 2147483647)) {
          field.push('BIGINT')
        } else {
          field.push('INT')
        }
      } else {
        field.push('INT')
      }
      if (unsigned) {
        field.push('UNSIGNED')
      }
    } else if (types.includes('string')) {
      if (!Object.hasOwn(rule, 'max')) {
        field.push('TEXT')
      } else if (Object.hasOwn(rule, 'min') && rule.min === rule.max) {
        field.push(`CHAR(${rule.max})`)
      } else {
        field.push(`VARCHAR(${rule.max})`)
      }
    } else if (types.includes('number')) {
      field.push('DOUBLE')
    } else if (types.includes('array') || types.includes('object')) {
      field.push('JSON')
    }

    if (!types.includes('null')) {
      field.push('NOT NULL')
    }

    if (Object.hasOwn(rule, 'default')) {
      if (rule.default === null) {
        field.push('DEFAULT NULL')
      } else if (types.includes('boolean')) {
        field.push(`DEFAULT ${rule.default ? 1 : 0}`)
      } else if (types.includes('integer') || types.includes('number')) {
        field.push(`DEFAULT ${rule.default}`)
      } else {
        field.push(`DEFAULT '${String(rule.default).replace(/'/g, "''")}'`)
      }
    } else if (types.includes('null')) {
      field.push('DEFAULT NULL')
    }

    if (name === model.idKey) {
      field.push('AUTO_INCREMENT')
    }

    return field.join(' ')
  }

  private _generateTableSQL(model: SchemaModel): string {
    const sep = this._oneLine ? ', ' : ',\n\t'
    let sql = this._comments ? `# Create table "${model.table}"\n\n` : ''
    sql += `CREATE TABLE \`${model.table}\` (\n\t`
    sql += Object.keys(model.validationRules).map(name => this._prepareField(model, name)).join(sep)
    sql += `,${this._oneLine ? ' ' : '\n\t'}PRIMARY KEY (\`${model.idKey}\`)`
    sql += `${this._oneLine ? '' : '\n'});`
    return sql
  }

  private _generateDropTableSQL(model: SchemaModel): string {
    return `DROP TABLE IF EXISTS \`${model.table}\`;`
  }

  private _generateIndexSQL(name: string, table: string, cols: string[], type: IndexType): string {
    const quotedCols = cols.map(c => `\`${c}\``).join(', ')
    if (type === 'unique') {
      return `CREATE UNIQUE INDEX \`${name}\` ON \`${table}\` (${quotedCols});`
    } else if (type === 'fulltext') {
      return `CREATE FULLTEXT INDEX \`${name}\` ON \`${table}\` (${quotedCols});`
    } else {
      return `CREATE INDEX \`${name}\` ON \`${table}\` (${quotedCols});`
    }
  }

  private _generateRegularIndexes(model: SchemaModel): string[] {
    if (!model.indexes) return []
    return Object.entries(model.indexes).map(([name, cols]) =>
      this._generateIndexSQL(name, model.table, cols, 'asc'),
    )
  }

  private _generateUniqueIndexes(model: SchemaModel): string[] {
    if (!model.uniqueKeys) return []
    return Object.entries(model.uniqueKeys).map(([name, cols]) =>
      this._generateIndexSQL(name, model.table, cols, 'unique'),
    )
  }

  private _generateFulltextIndexes(model: SchemaModel): string[] {
    if (!model.fulltextIndexes) return []
    return Object.entries(model.fulltextIndexes).map(([name, cols]) =>
      this._generateIndexSQL(name, model.table, cols, 'fulltext'),
    )
  }

  convert(models: SchemaModel[]): string[] {
    const queries: string[] = []
    for (const model of models) {
      queries.push(this._generateTableSQL(model))
      if (this._autoIndexes) {
        queries.push(
          ...this._generateRegularIndexes(model),
          ...this._generateUniqueIndexes(model),
          ...this._generateFulltextIndexes(model),
        )
      }
    }
    return queries
  }

  drop(models: SchemaModel[]): string[] {
    return models.map(model => this._generateDropTableSQL(model))
  }
}
