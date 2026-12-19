import { getPublicUrl } from "@/lib/storage";

jest.mock("@/lib/supabase");
const { MOCK_SUPABASE_URL } = jest.requireMock<typeof import("@/lib/__mocks__/supabase")>("@/lib/supabase");

describe("getPublicUrl", () => {
  it("builds the public URL of a path inside a bucket", () => {
    expect(getPublicUrl("audio", "tracks/neon-rain.wav")).toBe(
      `${MOCK_SUPABASE_URL}/storage/v1/object/public/audio/tracks/neon-rain.wav`,
    );
    expect(getPublicUrl("artwork", "albums/night-drive.png")).toBe(
      `${MOCK_SUPABASE_URL}/storage/v1/object/public/artwork/albums/night-drive.png`,
    );
  });

  it("returns full URLs unchanged", () => {
    expect(getPublicUrl("avatars", "https://lh3.example.com/a.png")).toBe("https://lh3.example.com/a.png");
    expect(getPublicUrl("audio", "file:///data/cache/t1.mp3")).toBe("file:///data/cache/t1.mp3");
  });

  it("returns null when there is no path", () => {
    expect(getPublicUrl("artwork", null)).toBeNull();
    expect(getPublicUrl("artwork", undefined)).toBeNull();
    expect(getPublicUrl("artwork", "")).toBeNull();
  });
});
