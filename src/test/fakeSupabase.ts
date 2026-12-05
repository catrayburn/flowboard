/**
 * In-memory stand-in for the Supabase client used by every test (wired up in src/test/setup.ts).
 * It supports just the query shapes the app uses — from().select/insert/update/delete with
 * eq/order/single/maybeSingle — against plain arrays, so tests never touch the real database.
 */
import { vi } from 'vitest'

type Row = Record<string, unknown>
type Table = 'boards' | 'cards'
type Op = 'select' | 'insert' | 'update' | 'delete'
type Result = { data: unknown; error: { message: string } | null }

export const db: Record<Table, Row[]> = { boards: [], cards: [] }

/** Every query the app ran, in order, for assertions like "no update was sent". */
export const queries: { table: Table; op: Op; payload?: unknown; filters: [string, unknown][] }[] = []

const failures = new Map<string, number>()

/** Make the next `times` queries of this kind fail, e.g. failNext('cards', 'update'). */
export function failNext(table: Table, op: Op, times = 1) {
  failures.set(`${table}.${op}`, times)
}

class Query implements PromiseLike<Result> {
  private op: Op = 'select'
  private payload: unknown
  private filters: [string, unknown][] = []
  private orderBy: { column: string; ascending: boolean } | null = null
  private mode: 'many' | 'single' | 'maybeSingle' = 'many'
  private returning = false
  private readonly table: Table

  constructor(table: Table) {
    this.table = table
  }

  select() {
    if (this.op !== 'select') this.returning = true
    return this
  }
  insert(payload: Row | Row[]) {
    this.op = 'insert'
    this.payload = payload
    return this
  }
  update(payload: Row) {
    this.op = 'update'
    this.payload = payload
    return this
  }
  delete() {
    this.op = 'delete'
    return this
  }
  eq(column: string, value: unknown) {
    this.filters.push([column, value])
    return this
  }
  order(column: string, options?: { ascending?: boolean }) {
    this.orderBy = { column, ascending: options?.ascending ?? true }
    return this
  }
  single() {
    this.mode = 'single'
    return this
  }
  maybeSingle() {
    this.mode = 'maybeSingle'
    return this
  }

  then<A = Result, B = never>(onFulfilled?: ((r: Result) => A | PromiseLike<A>) | null, onRejected?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return Promise.resolve().then(() => this.run()).then(onFulfilled, onRejected)
  }

  private matches = (row: Row) => this.filters.every(([column, value]) => row[column] === value)

  private run(): Result {
    queries.push({ table: this.table, op: this.op, payload: this.payload, filters: this.filters })
    const key = `${this.table}.${this.op}`
    const remaining = failures.get(key) ?? 0
    if (remaining > 0) {
      failures.set(key, remaining - 1)
      return { data: null, error: { message: 'Simulated failure' } }
    }

    const rows = db[this.table]
    let result: Row[] = []
    if (this.op === 'select') {
      result = rows.filter(this.matches).map((r) => ({ ...r }))
      if (this.orderBy) {
        const { column, ascending } = this.orderBy
        result.sort((a, b) => ((a[column] as number | string) > (b[column] as number | string) ? 1 : -1) * (ascending ? 1 : -1))
      }
    } else if (this.op === 'insert') {
      const inserted = (Array.isArray(this.payload) ? this.payload : [this.payload]).map((r) => ({
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        ...(r as Row),
      }))
      rows.push(...inserted)
      result = this.returning ? inserted.map((r) => ({ ...r })) : []
    } else if (this.op === 'update') {
      for (const row of rows.filter(this.matches)) Object.assign(row, this.payload)
    } else {
      db[this.table] = rows.filter((r) => !this.matches(r))
    }

    if (this.mode === 'single') return { data: result[0] ?? null, error: result[0] ? null : { message: 'No rows' } }
    if (this.mode === 'maybeSingle') return { data: result[0] ?? null, error: null }
    return { data: this.op === 'select' || this.returning ? result : null, error: null }
  }
}

type AuthCallback = (event: string, session: unknown) => void
const authListeners = new Set<AuthCallback>()
export const authState: { session: unknown } = { session: null }

export const supabase = {
  /** Lets a test prove it is talking to this fake, not the real client. */
  __isFake: true as const,
  from: (table: Table) => new Query(table),
  auth: {
    getSession: vi.fn(async () => ({ data: { session: authState.session }, error: null })),
    onAuthStateChange: vi.fn((callback: AuthCallback) => {
      authListeners.add(callback)
      return { data: { subscription: { unsubscribe: () => authListeners.delete(callback) } } }
    }),
    signInWithPassword: vi.fn(async (_credentials: { email: string; password: string }) => ({
      data: {},
      error: null as { message: string } | null,
    })),
    signUp: vi.fn(async (_credentials: { email: string; password: string }) => ({
      data: { session: null },
      error: null as { message: string } | null,
    })),
    signOut: vi.fn(async () => ({ error: null })),
  },
}

/** Reset tables, query log, failures and auth to a known state. Called before every test. */
export function resetFake(seed: Partial<Record<Table, Row[]>> = {}) {
  db.boards = (seed.boards ?? []).map((r) => ({ ...r }))
  db.cards = (seed.cards ?? []).map((r) => ({ ...r }))
  queries.length = 0
  failures.clear()
  authState.session = null
  authListeners.clear()
  for (const fn of Object.values(supabase.auth)) fn.mockClear()
}
