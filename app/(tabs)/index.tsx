import React from "react";
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Image } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/providers/ThemeProvider";
import { useRecentTracks } from "@/hooks/useLibrary";
import { useNewReleases, useRecommendedTracks } from "@/hooks/useTracks";
import { TrackWithRelations } from "@/lib/types";
import { SectionHeader } from "@/components/SectionHeader";
import { TrackRow } from "@/components/TrackRow";
import { getPublicUrl } from "@/lib/storage";

function RecentlyPlayed({ data }: { data: TrackWithRelations[] | undefined }) {
  const t = useTheme();
  if (!data?.length) return null;
  return (
    <View style={styles.section}>
      <SectionHeader title="Recently played" />
      <FlatList
        data={data.slice(0, 10)}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TrackRow
            track={item}
            onPress={() => router.push({ pathname: "/player", params: { trackId: item.id } })}
            showMenu
            artworkIconSize={32}
            style={styles.trackRow}
            durationStyle={styles.trackDuration}
          />
        )}
        ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: t.border }]} />}
      />
    </View>
  );
}

function RecommendedSection({ data, title }: { data: TrackWithRelations[] | undefined; title: string }) {
  const t = useTheme();
  if (!data?.length) return null;
  return (
    <View style={styles.section}>
      <SectionHeader
        title={title}
        onSeeAll={() => router.push({ pathname: "/(tabs)/search", params: { query: title.toLowerCase() } })}
      />
      <FlatList
        data={data.slice(0, 6)}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push({ pathname: "/player", params: { trackId: item.id } })}
            activeOpacity={0.7}
          >
            <View style={[styles.cardArtwork, { backgroundColor: t.surfaceElevated }]}>
              {item.artwork_path ? (
                <Image source={{ uri: getPublicUrl("artwork", item.artwork_path) ?? undefined }} style={styles.cardArtworkImage} resizeMode="cover" />
              ) : (
                <Ionicons name="musical-notes" size={40} color={t.textMuted} />
              )}
            </View>
            <Text style={[styles.cardTitle, { color: t.text }]} numberOfLines={1}>{item.title}</Text>
            <Text style={[styles.cardSubtitle, { color: t.textSecondary }]} numberOfLines={1}>
              {item.artist?.name || "Unknown Artist"}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

export default function HomeScreen() {
  const t = useTheme();

  const { data: recentTracks } = useRecentTracks();

  const { data: recommendedTracks } = useRecommendedTracks();

  const { data: newReleases } = useNewReleases();

  return (
    <View style={[styles.container, { backgroundColor: t.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: t.text }]}>Home</Text>
        <Ionicons name="notifications-outline" size={26} color={t.text} />
      </View>
      <View style={styles.greeting}>
        <Text style={[styles.greetingText, { color: t.text }]}>Good evening</Text>
        <Text style={[styles.greetingName, { color: t.text }]}>Venkatesh</Text>
      </View>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={22} color={t.textMuted} style={styles.searchIcon} />
        <Text style={[styles.searchPlaceholder, { color: t.textMuted }]}>Search songs, artists, albums</Text>
      </View>
      <View style={styles.madeForYou}>
        <SectionHeader
          title="Made for you"
          onSeeAll={() => router.push("/(tabs)/search")}
        />
        <FlatList
          data={recommendedTracks?.slice(0, 4) || []}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.bigCard}
              onPress={() => router.push({ pathname: "/player", params: { trackId: item.id } })}
              activeOpacity={0.7}
            >
              <View style={[styles.bigCardArtwork, { backgroundColor: t.surfaceElevated }]}>
                {item.artwork_path ? (
                  <Image source={{ uri: getPublicUrl("artwork", item.artwork_path) ?? undefined }} style={styles.bigCardArtworkImage} resizeMode="cover" />
                ) : (
                  <Ionicons name="musical-notes" size={48} color={t.textMuted} />
                )}
              </View>
              <View style={styles.bigCardOverlay} />
              <View style={styles.bigCardContent}>
                <Text style={styles.bigCardLabel}>RECOMMENDED</Text>
                <Text style={[styles.bigCardTitle, { color: t.text }]} numberOfLines={2}>{item.title}</Text>
                <Text style={[styles.bigCardSubtitle, { color: t.textSecondary }]} numberOfLines={1}>
                  {item.artist?.name || "Unknown Artist"}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      </View>
      <RecommendedSection data={newReleases} title="New releases" />
      <RecommendedSection data={recommendedTracks} title="Based on your listening" />
      <RecentlyPlayed data={recentTracks} />
      <View style={styles.bottomSpacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16 },
  headerTitle: { fontSize: 28, fontWeight: "700", letterSpacing: -0.5 },
  greeting: { paddingHorizontal: 20, marginBottom: 8 },
  greetingText: { fontSize: 14, color: "#A8A0B8" },
  greetingName: { fontSize: 28, fontWeight: "700", marginTop: 4 },
  searchBar: { flexDirection: "row", alignItems: "center", backgroundColor: "#1A1A22", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginHorizontal: 20, marginBottom: 24 },
  searchIcon: { marginRight: 10 },
  searchPlaceholder: { fontSize: 16, flex: 1 },
  section: { marginBottom: 32 },
  horizontalList: { paddingHorizontal: 20, gap: 16 },
  card: { width: 160, gap: 8 },
  cardArtwork: { width: 160, height: 160, borderRadius: 8, overflow: "hidden" },
  cardArtworkImage: { width: "100%", height: "100%" },
  cardTitle: { fontSize: 14, fontWeight: "600" },
  cardSubtitle: { fontSize: 12 },
  bigCard: { width: "85%", height: 240, borderRadius: 16, overflow: "hidden", position: "relative" },
  bigCardArtwork: { width: "100%", height: "100%" },
  bigCardArtworkImage: { width: "100%", height: "100%" },
  bigCardOverlay: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(14,14,18,0.6)" },
  bigCardContent: { position: "absolute", bottom: 20, left: 20, right: 20 },
  bigCardLabel: { fontSize: 10, fontWeight: "600", color: "#D4A853", letterSpacing: 1, marginBottom: 4 },
  bigCardTitle: { fontSize: 22, fontWeight: "700", lineHeight: 28 },
  bigCardSubtitle: { fontSize: 14, marginTop: 2 },
  trackRow: { paddingHorizontal: 20 },
  trackDuration: { marginRight: 8 },
  separator: { height: 1, marginLeft: 88 },
  madeForYou: { marginBottom: 8 },
  bottomSpacer: { height: 100 },
});