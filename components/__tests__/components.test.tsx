import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { TrackRow } from "@/components/TrackRow";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBanner } from "@/components/ErrorBanner";
import { SectionHeader } from "@/components/SectionHeader";
import type { TrackWithRelations } from "@/lib/types";

const track: TrackWithRelations = {
  id: "t1",
  title: "Night Drive",
  artist_id: "a1",
  album_id: "al1",
  duration_ms: 61_000,
  genre: null,
  language: null,
  artwork_path: null,
  audio_path: "https://example.com/t1.mp3",
  rights_note: null,
  created_at: "2026-01-01T00:00:00Z",
  artist: { id: "a1", name: "Aurora", created_at: "2026-01-01T00:00:00Z" },
  album: { id: "al1", title: "Lights", artist_id: "a1", artwork_path: null, created_at: "2026-01-01T00:00:00Z" },
};

describe("TrackRow", () => {
  it("shows title, 'Artist · Album' and formatted duration by default", async () => {
    const onPress = jest.fn();
    await render(<TrackRow track={track} onPress={onPress} />);
    expect(screen.getByText("Night Drive")).toBeTruthy();
    expect(screen.getByText("Aurora · Lights")).toBeTruthy();
    expect(screen.getByText("1:01")).toBeTruthy();
    await fireEvent.press(screen.getByText("Night Drive"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("shows only the artist when showAlbum is false", async () => {
    await render(<TrackRow track={track} onPress={() => {}} showAlbum={false} />);
    expect(screen.getByText("Aurora")).toBeTruthy();
    expect(screen.queryByText("Aurora · Lights")).toBeNull();
  });

  it("falls back to Unknown Artist / Unknown Album", async () => {
    await render(<TrackRow track={{ ...track, artist: null, album: null }} onPress={() => {}} />);
    expect(screen.getByText("Unknown Artist · Unknown Album")).toBeTruthy();
  });
});

describe("EmptyState", () => {
  it("renders title and optional subtitle", async () => {
    await render(<EmptyState icon="search-outline" title="No results" subtitle="Try again" variant="large" />);
    expect(screen.getByText("No results")).toBeTruthy();
    expect(screen.getByText("Try again")).toBeTruthy();
  });
});

describe("ErrorBanner", () => {
  it("renders the message", async () => {
    await render(<ErrorBanner message="Invalid login credentials" />);
    expect(screen.getByText("Invalid login credentials")).toBeTruthy();
  });

  it("renders nothing for an empty message", async () => {
    await render(<ErrorBanner message="" />);
    expect(screen.toJSON()).toBeNull();
  });
});

describe("SectionHeader", () => {
  it("shows 'See all' only when onSeeAll is provided", async () => {
    const onSeeAll = jest.fn();
    await render(<SectionHeader title="New releases" onSeeAll={onSeeAll} />);
    await fireEvent.press(screen.getByText("See all"));
    expect(onSeeAll).toHaveBeenCalled();
  });

  it("hides 'See all' without a handler", async () => {
    await render(<SectionHeader title="Recently played" />);
    expect(screen.queryByText("See all")).toBeNull();
  });
});
