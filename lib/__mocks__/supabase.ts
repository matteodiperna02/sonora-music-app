/**
 * Manual Jest mock of lib/supabase.ts.
 *
 * Usage in a test:
 *   jest.mock("../lib/supabase");   // path relative to the test file
 *   const { supabase, mockQueryResult } =
 *     jest.requireMock<typeof import("../lib/__mocks__/supabase")>("../lib/supabase");
 *   mockQueryResult({ data: [...], error: null });
 *
 * Every query-builder method returns the same chainable object; awaiting it
 * (or calling .single() / .maybeSingle()) resolves to the configured result.
 */
type QueryResult = { data: unknown; error: unknown };

let nextResult: QueryResult = { data: null, error: null };

export function mockQueryResult(result: Partial<QueryResult>) {
  nextResult = { data: null, error: null, ...result };
}

const chainMethods = [
  "select", "insert", "update", "upsert", "delete",
  "eq", "neq", "in", "ilike", "like", "gt", "gte", "lt", "lte",
  "order", "limit", "range", "match", "filter", "or",
] as const;

type ChainMethod = (typeof chainMethods)[number];

export type MockQueryBuilder = {
  [K in ChainMethod]: jest.Mock<MockQueryBuilder, unknown[]>;
} & {
  single: jest.Mock<Promise<QueryResult>, []>;
  maybeSingle: jest.Mock<Promise<QueryResult>, []>;
  then: Promise<QueryResult>["then"];
};

function createQueryBuilder(): MockQueryBuilder {
  const builder = {} as MockQueryBuilder;
  for (const method of chainMethods) {
    builder[method] = jest.fn(() => builder);
  }
  builder.single = jest.fn(() => Promise.resolve(nextResult));
  builder.maybeSingle = jest.fn(() => Promise.resolve(nextResult));
  builder.then = (onFulfilled, onRejected) => Promise.resolve(nextResult).then(onFulfilled, onRejected);
  return builder;
}

export const MOCK_SUPABASE_URL = "https://mock.supabase.co";

export const supabase = {
  from: jest.fn((_table: string) => createQueryBuilder()),
  rpc: jest.fn(() => Promise.resolve(nextResult)),
  auth: {
    getSession: jest.fn(() => Promise.resolve({ data: { session: null }, error: null })),
    onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
    signInWithPassword: jest.fn(() => Promise.resolve({ data: {}, error: null })),
    signUp: jest.fn(() => Promise.resolve({ data: { user: null, session: null }, error: null })),
    signInWithOAuth: jest.fn(() => Promise.resolve({ data: { url: null }, error: null })),
    signInWithOtp: jest.fn(() => Promise.resolve({ data: {}, error: null })),
    verifyOtp: jest.fn(() => Promise.resolve({ data: {}, error: null })),
    signOut: jest.fn(() => Promise.resolve({ error: null })),
  },
  channel: jest.fn(() => ({
    on: jest.fn().mockReturnThis(),
    subscribe: jest.fn().mockReturnThis(),
    track: jest.fn(() => Promise.resolve("ok")),
    untrack: jest.fn(() => Promise.resolve("ok")),
    send: jest.fn(() => Promise.resolve("ok")),
    presenceState: jest.fn(() => ({})),
  })),
  removeChannel: jest.fn(() => Promise.resolve("ok")),
  storage: {
    from: jest.fn((bucket: string) => ({
      getPublicUrl: jest.fn((path: string) => ({
        data: { publicUrl: `${MOCK_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}` },
      })),
    })),
  },
};

export const isSupabaseConfigured = true;
