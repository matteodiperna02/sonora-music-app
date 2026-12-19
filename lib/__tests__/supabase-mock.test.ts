jest.mock("../supabase");

const { mockQueryResult, supabase } =
  jest.requireMock<typeof import("../__mocks__/supabase")>("../supabase");

describe("supabase manual mock", () => {
  it("resolves chained queries with the configured result", async () => {
    mockQueryResult({ data: [{ id: "t1" }] });
    const result = await supabase.from("tracks").select("*").eq("id", "t1").limit(1);
    expect(result).toEqual({ data: [{ id: "t1" }], error: null });
    expect(supabase.from).toHaveBeenCalledWith("tracks");
  });

  it("resolves .single() with the configured result", async () => {
    mockQueryResult({ data: { id: "t1" } });
    await expect(supabase.from("tracks").select("*").single()).resolves.toEqual({
      data: { id: "t1" },
      error: null,
    });
  });
});
