import { getTracksByIds, searchArtists, searchTracks, getTrack } from "@/lib/api/tracks";
import { getRecentTracks, getUserPlaylists } from "@/lib/api/library";

jest.mock("@/lib/supabase");

const { supabase, mockQueryResult } =
  jest.requireMock<typeof import("@/lib/__mocks__/supabase")>("@/lib/supabase");

beforeEach(() => {
  jest.clearAllMocks();
  mockQueryResult({ data: null });
});

describe("tracks api", () => {
  it("returns tracks in the order of the requested ids and drops missing ones", async () => {
    mockQueryResult({ data: [{ id: "b" }, { id: "a" }] });
    const result = await getTracksByIds(["a", "missing", "b"]);
    expect(result.map((t) => t.id)).toEqual(["a", "b"]);
  });

  it("does not query when there are no ids, no id or an empty search", async () => {
    await expect(getTracksByIds([])).resolves.toEqual([]);
    await expect(getTrack(undefined)).resolves.toBeNull();
    await expect(searchTracks("   ")).resolves.toEqual([]);
    await expect(searchArtists("")).resolves.toEqual([]);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("searches tracks by title", async () => {
    mockQueryResult({ data: [{ id: "t1" }] });
    await expect(searchTracks("night")).resolves.toEqual([{ id: "t1" }]);
    expect(supabase.from).toHaveBeenCalledWith("tracks");
  });
});

describe("library api", () => {
  it("returns empty lists without a session", async () => {
    await expect(getRecentTracks()).resolves.toEqual([]);
    await expect(getUserPlaylists()).resolves.toEqual([]);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("maps play history rows to tracks for the signed-in user", async () => {
    supabase.auth.getSession.mockResolvedValueOnce({
      data: { session: { user: { id: "u1" } } },
      error: null,
    } as never);
    mockQueryResult({ data: [{ tracks: { id: "t1" } }, { tracks: null }, { tracks: { id: "t2" } }] });
    await expect(getRecentTracks()).resolves.toEqual([{ id: "t1" }, { id: "t2" }]);
    expect(supabase.from).toHaveBeenCalledWith("play_history");
  });
});
