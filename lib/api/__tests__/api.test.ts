import { getTracksByIds, searchArtists, searchTracks, getTrack, getRecommendedTracks, TRACK_SELECT } from "@/lib/api/tracks";
import { extractTracks, getFavoriteTracks, getLibraryAlbums, getRecentTracks, getUserPlaylists } from "@/lib/api/library";
import { getRoomMembers } from "@/lib/api/rooms";
import type { TrackWithRelations } from "@/lib/types";

jest.mock("@/lib/supabase");

const { supabase, mockQueryResult } =
  jest.requireMock<typeof import("@/lib/__mocks__/supabase")>("@/lib/supabase");

/** The `select` argument of the n-th `supabase.from(...)` call. */
function selectArg(call = 0) {
  return supabase.from.mock.results[call].value.select.mock.calls[0][0];
}

function signIn() {
  supabase.auth.getSession.mockResolvedValueOnce({
    data: { session: { user: { id: "u1" } } },
    error: null,
  } as never);
}

const track = (id: string) => ({ id, artist: { id: "a1", name: "Luna Vale" }, album: null }) as unknown as TrackWithRelations;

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

  it("selects artist and album under the singular aliases", async () => {
    expect(TRACK_SELECT).toBe("*, artist:artists(*), album:albums(*)");
    mockQueryResult({ data: [] });
    await getRecommendedTracks();
    expect(selectArg()).toBe(TRACK_SELECT);
  });

  it("throws query errors so screens can show them", async () => {
    mockQueryResult({ data: null, error: { message: "boom" } });
    await expect(getRecommendedTracks()).rejects.toEqual({ message: "boom" });
  });
});

describe("extractTracks", () => {
  it("returns the nested tracks in order and skips deleted ones", () => {
    expect(extractTracks([{ track: track("t1") }, { track: null }, { track: track("t2") }])).toEqual([
      track("t1"),
      track("t2"),
    ]);
  });

  it("handles a null result", () => {
    expect(extractTracks(null)).toEqual([]);
  });
});

describe("library api", () => {
  it("returns empty lists without a session", async () => {
    await expect(getRecentTracks()).resolves.toEqual([]);
    await expect(getUserPlaylists()).resolves.toEqual([]);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("maps play history rows to tracks with artist and album", async () => {
    signIn();
    mockQueryResult({ data: [{ track: track("t1") }, { track: null }, { track: track("t2") }] });
    await expect(getRecentTracks()).resolves.toEqual([track("t1"), track("t2")]);
    expect(supabase.from).toHaveBeenCalledWith("play_history");
    expect(selectArg()).toBe(`played_at, track:tracks(${TRACK_SELECT})`);
  });

  it("maps favorites to tracks with artist and album", async () => {
    signIn();
    mockQueryResult({ data: [{ track: track("t3") }] });
    await expect(getFavoriteTracks()).resolves.toEqual([track("t3")]);
    expect(selectArg()).toBe(`created_at, track:tracks(${TRACK_SELECT})`);
  });

  it("selects albums with their artist", async () => {
    signIn();
    mockQueryResult({ data: [] });
    await getLibraryAlbums();
    expect(selectArg()).toBe("*, artist:artists(*)");
  });
});

describe("rooms api", () => {
  it("selects members with their profile", async () => {
    mockQueryResult({ data: [] });
    await expect(getRoomMembers("r1")).resolves.toEqual([]);
    expect(selectArg()).toBe("*, profile:profiles(*)");
  });
});
