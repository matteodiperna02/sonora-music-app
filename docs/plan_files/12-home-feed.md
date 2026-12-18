# 12 — Home: scrolling, dynamic greeting, refresh, active rooms

**Size**: M · **Prerequisites**: 05, 11 (17 for the rooms section) · **Reference**: PROJECT_GUIDE.md §6 (Home), §9 item 9

## Problem
In [app/(tabs)/index.tsx](../../app/(tabs)/index.tsx):
- the container is a `View`: the page **doesn't scroll**, sections below the fold are unreachable;
- hard-coded "Good evening" greeting and hard-coded name "Venkatesh";
- the search bar is a fake `Text`, not tappable; the notifications icon does nothing;
- `onRefresh` exists but isn't wired up and doesn't reload anything;
- "Made for you" and "Based on your listening" show the same 20 arbitrary tracks;
- no loading/error/empty list handling;
- the README promises that Home shows **rooms**, which don't appear.

## Goal / completion criteria
- [ ] Scrollable Home, with working pull-to-refresh.
- [ ] Time-of-day greeting and the profile's real name.
- [ ] Sections with distinct, well-motivated content.
- [ ] "Active rooms" section (after plan 17).
- [ ] Loading (skeleton), error (with "Retry") and empty states.

## Roadmap

### Phase 1 — Layout
1. [ ] Replace the root `View` with a `ScrollView` (or better a vertical `FlatList`/`SectionList` with the sections as items, to avoid vertical lists nested in a ScrollView).
2. [ ] The "Recently played" list (today a nested vertical `FlatList`) should be rendered as a simple `map` of at most 10 items, or as a section of the `SectionList`.
3. [ ] `SafeAreaView`/`useSafeAreaInsets` for the top padding; bottom padding for the mini-player and tab bar (plan 09).

### Phase 2 — Header
4. [ ] Greeting based on local time: "Good morning" (5–12), "Good afternoon" (12–18), "Good evening" (18–5). Prepare the strings for i18n (plan 16).
5. [ ] Name from `profile.display_name` (fallback: the part of the email before the `@`, then no name).
6. [ ] Search bar → `Pressable` that navigates to the Search tab with autofocus on the field.
7. [ ] Notifications icon: remove it until notifications exist (plan 16), to avoid dead buttons.

### Phase 3 — Content
8. [ ] "Made for you": tracks from the user's most-listened genres (from `play_history`), with fallback to the most popular tracks. Implement as an SQL/RPC function `get_recommended_tracks(user_id)` to avoid downloading unnecessary data.
9. [ ] "New releases": `order by created_at desc` (already exists, just needs fixing with plan 05).
10. [ ] "Based on your listening": tracks by the same artists listened to recently, excluding those already listened to.
11. [ ] "Recently played": from plan 11, deduplicated.
12. [ ] "See all" leads to a dedicated list screen (`app/browse/[section].tsx`) instead of passing ignored params to search.

### Phase 4 — Active rooms (after plan 17)
13. [ ] "Listen together" section: public rooms with `playing` status and rooms of friends/rooms you're a member of, with current track and number of listeners.
14. [ ] "Create room" button (plan 17).
15. [ ] Automatic update: refetch every 30 s or realtime subscription to the `rooms` table (plan 18).

### Phase 5 — States and refresh
16. [ ] `RefreshControl` wired to `queryClient.invalidateQueries` for the Home queries, with `refreshing` bound to the real `isFetching` (not to a `setTimeout`).
17. [ ] Skeleton for each section while loading.
18. [ ] Error: banner with "Retry" (`refetch`).
19. [ ] New user with no listens: hide the personalized sections and show a prompt ("Start listening to get recommendations").

### Phase 6 — Interactions
20. [ ] Tap a track → `playQueue(section, index)` (plan 09).
21. [ ] "…" icon on rows → same context menu as the player (plan 09, step 24).

## Verification
- On a small screen (iPhone SE) all sections are reachable by scrolling.
- Pull-to-refresh shows the spinner until the queries finish.
- With a new account: greeting with the correct name, personalized sections hidden.

## Risks and notes
- "Real" recommendations are a project of their own: here the goal is simple and honest logic, not a recommendation algorithm.
