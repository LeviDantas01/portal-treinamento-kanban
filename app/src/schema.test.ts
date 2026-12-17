import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type Field = Record<string, any>
type Collection = {
  name: string
  listRule: string | null
  viewRule: string | null
  createRule: string | null
  updateRule: string | null
  deleteRule: string | null
  fields: Field[]
  indexes: string[]
}

const schema: Collection[] = JSON.parse(
  readFileSync(new URL('../../pocketbase/pb_schema.json', import.meta.url), 'utf-8'),
)
const col = (name: string) => schema.find((c) => c.name === name)!
const field = (c: Collection, name: string) => c.fields.find((f) => f.name === name)!
const AUTH = '@request.auth.id != ""'

describe('pb_schema.json: card_tags', () => {
  const c = col('card_tags')

  it('existe', () => expect(c).toBeDefined())

  it('card_id: texto obrigatório (2.2)', () => {
    const f = field(c, 'card_id')
    expect(f.type).toBe('text')
    expect(f.required).toBe(true)
  })

  it('índice único em card_id (2.2)', () => {
    expect(c.indexes.some((i) => /UNIQUE INDEX/i.test(i) && /\(`card_id`\)/.test(i))).toBe(true)
  })

  it('tag: texto opcional, máx. 60 (2.3)', () => {
    const f = field(c, 'tag')
    expect(f.type).toBe('text')
    expect(f.required).toBe(false)
    expect(f.max).toBe(60)
  })

  it('updated_by: relação opcional com users (2.4)', () => {
    const f = field(c, 'updated_by')
    expect(f.type).toBe('relation')
    expect(f.required).toBe(false)
    expect(f.collectionId).toBe('_pb_users_auth_')
  })

  it('updated_by_name: texto opcional, máx. 60 (2.5)', () => {
    const f = field(c, 'updated_by_name')
    expect(f.type).toBe('text')
    expect(f.required).toBe(false)
    expect(f.max).toBe(60)
  })

  it('regras de acesso (2.6, 2.7, 2.8)', () => {
    expect(c.listRule).toBe('')
    expect(c.viewRule).toBe('')
    expect(c.createRule).toBe(AUTH)
    expect(c.updateRule).toBe(AUTH)
    expect(c.deleteRule).toBeNull()
  })
})

describe('pb_schema.json: suggestions', () => {
  const c = col('suggestions')

  it('existe', () => expect(c).toBeDefined())

  it('name: texto opcional, máx. 60 (2.9)', () => {
    const f = field(c, 'name')
    expect(f.type).toBe('text')
    expect(f.required).toBe(false)
    expect(f.max).toBe(60)
  })

  it('text: texto obrigatório, máx. 2000 (2.10)', () => {
    const f = field(c, 'text')
    expect(f.type).toBe('text')
    expect(f.required).toBe(true)
    expect(f.max).toBe(2000)
  })

  it('status: select com os 4 valores (2.11)', () => {
    const f = field(c, 'status')
    expect(f.type).toBe('select')
    expect([...f.values].sort()).toEqual(['descartada', 'nova', 'virou_issue', 'vista'])
  })

  it('regras de acesso (2.12, 2.13, 2.14)', () => {
    expect(c.listRule).toBe('')
    expect(c.viewRule).toBe('')
    expect(c.createRule).toBe('@request.body.status:isset = false')
    expect(c.updateRule).toBe(AUTH)
    expect(c.deleteRule).toBe(AUTH)
  })
})
