import { useRouter } from "expo-router";
import type React from "react";
import { useMemo, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "./Icon";
import { Scaled } from "./Scaled";
import { juzOf, juzStart, PAGES, pageOf, pageStart } from "@/data/mushaf";
import { surahDone, useProgress } from "@/lib/progress";
import { jumpToPage, showFeed } from "@/lib/nav";
import { usePrefs } from "@/lib/store";
import { arabicNumber, revealedIn, SURAHS } from "@/lib/quran";
import { fold } from "@/lib/fold";
import { fonts, mix, usePalette } from "@/lib/theme";

const POPULAR = [18, 36, 67, 55, 56, 1, 112];
type Tab = "surah" | "juz" | "page";
const label = (s: number, a: number) => `${SURAHS[s - 1][0]} ${s}:${a}`;

/**
 * Go to any part of the Quran: by surah, juz or page.
 * Used by the Quran tab and the "Go to" screen (the surah name on a card, search): picking opens the feed's
 * Quran reading there. From page view (toPages) it turns the page view to that page instead.
 * `title` and `close` set the header; `extra` sits above the list (the Quran tab's tools).
 */
export function QuranIndex({ toPages = false, title = "Go to", close = false, extra, bottomPad, hero }: { toPages?: boolean; title?: string; close?: boolean; extra?: React.ReactNode; bottomPad?: number; /** A scene at the top that scrolls with the list (the Quran tab); replaces the plain title. */ hero?: React.ReactNode }) {
  const pal = usePalette();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { progress } = useProgress();
  const prefs = usePrefs();
  const [tab, setTab] = useState<Tab>("surah");
  const [q, setQ] = useState("");
  const [pageQ, setPageQ] = useState("");

  const here = toPages
    ? pageStart(prefs.mushafPage || 1)
    : prefs.place
      ? [prefs.place.s, prefs.place.a]
      : null;
  const hereJuz = here ? juzOf(here[0], here[1]) : 0;
  const hereS = here ? here[0] : 0;
  // In the Go to sheet, open the surah list at the surah you're reading (not at al-Fatihah). Once only, and not
  // on the Quran tab, where the list sits under the scene.
  const surahList = useRef<FlatList<{ s: number; name: string; ar: string; meaning: string; count: number }>>(null);
  const jumped = useRef(false);
  const jumpToHere = () => {
    if (jumped.current || hero || !hereS || hereS < 4 || q.trim()) return;
    jumped.current = true;
    setTimeout(() => surahList.current?.scrollToIndex({ index: hereS - 1, viewPosition: 0.25, animated: false }), 0);
  };

  const list = useMemo(() => {
    const all = SURAHS.map((x, i) => ({
      s: i + 1,
      name: x[0],
      ar: x[1],
      meaning: x[2],
      count: x[3],
    }));
    const t = q.trim();
    if (!t) return all;
    if (/^\d+$/.test(t)) return all.filter((x) => String(x.s).startsWith(t));
    const f = fold(t);
    return all.filter(
      (x) =>
        fold(x.name).includes(f) ||
        fold(x.meaning).includes(f) ||
        x.ar.includes(t),
    );
  }, [q]);

  const go = (s: number, a = 1) => {
    if (toPages) {
      jumpToPage(pageOf(s, a));
      router.back();
      return;
    }
    prefs.readAt(s, a);
    showFeed(router);
  };
  const goPage = (p: number) => {
    if (toPages) {
      jumpToPage(p);
      router.back();
      return;
    }
    const [s, a] = pageStart(p);
    go(s, a);
  };
  const typed = Number(pageQ);
  const pageOk = Number.isInteger(typed) && typed >= 1 && typed <= PAGES;

  const header = (
    <View style={{ padding: 18, paddingBottom: 10, gap: 14 }}>
      {extra}
      {here && (
        <Pressable
          onPress={() => (toPages ? router.back() : go(here[0], here[1]))}
          style={({ pressed }) => [
            styles.cont,
            {
              backgroundColor: pressed
                ? mix(pal.surface, pal.accent, 0.12)
                : mix(pal.surface, pal.accent, 0.06),
              borderColor: mix(pal.line, pal.accent, 0.4),
            },
          ]}
          accessibilityRole="button"
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.contEyebrow, { color: pal.accent }]}>
              {toPages ? "YOU’RE ON" : "CONTINUE WHERE YOU LEFT OFF"}
            </Text>
            <Text style={[styles.name, { color: pal.text }]}>
              {toPages
                ? `Page ${prefs.mushafPage || 1} · ${SURAHS[here[0] - 1][0]}`
                : label(here[0], here[1])}
            </Text>
            <Text style={[styles.meta, { color: pal.muted }]}>
              Juz {hereJuz} · Page{" "}
              {toPages ? prefs.mushafPage || 1 : pageOf(here[0], here[1])}
            </Text>
          </View>
          <Icon name="chevron" size={18} color={pal.accent} />
        </Pressable>
      )}
      <View
        style={[styles.seg, { backgroundColor: mix(pal.bg, pal.text, 0.06) }]}
        accessibilityRole="tablist"
      >
        {(
          [
            ["surah", "Surah"],
            ["juz", "Juz"],
            ["page", "Page"],
          ] as const
        ).map(([t, l]) => {
          const on = tab === t;
          return (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[
                styles.segBtn,
                on && { backgroundColor: pal.surface, shadowOpacity: 0.08 },
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <Text
                style={[styles.segText, { color: on ? pal.text : pal.muted }]}
              >
                {l}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {tab === "surah" && (
        <>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search: Yasin, Mulk, 18…"
            placeholderTextColor={pal.muted}
            autoCorrect={false}
            autoCapitalize="none"
            clearButtonMode="while-editing"
            returnKeyType="search"
            style={[
              styles.search,
              {
                color: pal.text,
                borderColor: pal.line,
                backgroundColor: pal.surface,
              },
            ]}
            accessibilityLabel="Search surahs"
          />
          {!q && (
            <View style={styles.chips}>
              {POPULAR.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => go(s)}
                  style={[
                    styles.chip,
                    { borderColor: pal.line, backgroundColor: pal.surface },
                  ]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.chipText, { color: pal.text }]}>
                    {SURAHS[s - 1][0]}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          {!!q && list.length === 0 && (
            <Text style={[styles.meta, { color: pal.muted }]}>
              No surah matches "{q}".
            </Text>
          )}
        </>
      )}
      {tab === "page" && (
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              value={pageQ}
              onChangeText={(t) => setPageQ(t.replace(/\D/g, "").slice(0, 3))}
              placeholder={`Page number, 1 to ${PAGES}`}
              placeholderTextColor={pal.muted}
              keyboardType="number-pad"
              returnKeyType="go"
              onSubmitEditing={() => pageOk && goPage(typed)}
              style={[
                styles.search,
                {
                  flex: 1,
                  color: pal.text,
                  borderColor: pal.line,
                  backgroundColor: pal.surface,
                },
              ]}
              accessibilityLabel="Page number"
            />
            <Pressable
              onPress={() => pageOk && goPage(typed)}
              disabled={!pageOk}
              style={[
                styles.goBtn,
                { backgroundColor: pal.text, opacity: pageOk ? 1 : 0.35 },
              ]}
              accessibilityRole="button"
            >
              <Text style={[styles.goText, { color: pal.bg }]}>Go</Text>
            </Pressable>
          </View>
          {pageOk ? (
            <Scaled style={[styles.meta, { color: pal.muted }]}>
              Page {typed} starts at {label(...pageStart(typed))} · Juz{" "}
              {juzOf(...pageStart(typed))}
            </Scaled>
          ) : (
            <Scaled style={[styles.meta, { color: pal.muted }]}>
              The page numbers of the printed Madani Mushaf, the copy most
              mosques use.
            </Scaled>
          )}
        </View>
      )}
    </View>
  );

  const listHead = hero ? (
    <>
      {hero}
      <View style={[styles.sheet, { backgroundColor: pal.bg }]}>{header}</View>
    </>
  ) : (
    header
  );

  return (
    <View style={[styles.root, { backgroundColor: pal.bg }]}>
      {!hero && <View
        style={[
          styles.head,
          { paddingTop: insets.top + 12, borderBottomColor: close ? pal.line : "transparent" },
        ]}
      >
        <Text style={[styles.title, { color: pal.text, flex: 1 }, !close && styles.tabTitle]}>{title}</Text>
        {close && (
        <Pressable
          onPress={() => router.back()}
          style={[styles.x, { borderColor: pal.line }]}
          accessibilityRole="button"
          accessibilityLabel="Close"
          hitSlop={8}
        >
          <Icon name="close" size={16} color={pal.text} />
        </Pressable>
        )}
      </View>}
      {tab === "surah" ? (
        <FlatList
          key="surah"
          ref={surahList}
          data={list}
          onLayout={jumpToHere}
          onScrollToIndexFailed={(e) => {
            // Rows far down aren't drawn yet: scroll near them, then try again once they are.
            surahList.current?.scrollToOffset({ offset: Math.max(e.averageItemLength, 60) * e.index, animated: false });
            setTimeout(() => surahList.current?.scrollToIndex({ index: e.index, viewPosition: 0.25, animated: false }), 120);
          }}
          keyExtractor={(x) => String(x.s)}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingBottom: bottomPad ?? insets.bottom + 24 }}
          ListHeaderComponent={listHead}
          renderItem={({ item }) => {
            const done = surahDone(progress, item.s);
            const now = item.s === hereS;
            return (
              <Pressable
                onPress={() => go(item.s)}
                style={({ pressed }) => [
                  styles.row,
                  {
                    borderBottomColor: pal.line,
                    backgroundColor:
                      pressed || now
                        ? mix(pal.bg, pal.accent, 0.08)
                        : "transparent",
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${item.s}. ${item.name}, ${item.meaning}, ${item.count} ayat, revealed in ${revealedIn(item.s)}${done ? ", read" : ""}${now ? ", you are here" : ""}`}
              >
                {/* The filled circle marks where you are; a surah you've read gets a green ring and a small tick. */}
                <View
                  style={[
                    styles.num,
                    {
                      borderColor: now || done ? pal.accent : pal.line,
                      borderWidth: now ? 0 : done ? 1.5 : 1,
                      backgroundColor: now ? pal.accent : "transparent",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.numText,
                      { color: now ? pal.onAccent : done ? pal.accent : pal.muted },
                    ]}
                  >
                    {item.s}
                  </Text>
                  {done && !now && (
                    <View style={[styles.tick, { backgroundColor: pal.accent, borderColor: pal.bg }]}>
                      <Icon name="check" size={8} color={pal.onAccent} strokeWidth={3} />
                    </View>
                  )}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Scaled style={[styles.name, { color: pal.text }]}>
                    {item.name}
                  </Scaled>
                  <Scaled
                    style={[
                      styles.meta,
                      { color: now ? pal.accent : pal.muted },
                    ]}
                  >
                    {now ? "You’re here · " : ""}
                    {item.meaning} · {item.count} ayat ·{" "}
                    {revealedIn(item.s) === "Makkah" ? "Makkan" : "Madinan"}
                    {done && !now ? " · read ✓" : ""}
                  </Scaled>
                </View>
                <Text style={[styles.ar, { color: pal.text }]}>{item.ar}</Text>
              </Pressable>
            );
          }}
        />
      ) : tab === "juz" ? (
        <FlatList
          key="juz"
          data={Array.from({ length: 30 }, (_, i) => i + 1)}
          keyExtractor={(j) => String(j)}
          contentContainerStyle={{ paddingBottom: bottomPad ?? insets.bottom + 24 }}
          ListHeaderComponent={listHead}
          renderItem={({ item: j }) => {
            const [s, a] = juzStart(j);
            const now = j === hereJuz;
            return (
              <Pressable
                onPress={() => go(s, a)}
                style={({ pressed }) => [
                  styles.row,
                  {
                    borderBottomColor: pal.line,
                    backgroundColor:
                      pressed || now
                        ? mix(pal.bg, pal.accent, 0.08)
                        : "transparent",
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Juz ${j}, starts at ${label(s, a)}${now ? ", you are here" : ""}`}
              >
                <View
                  style={[
                    styles.num,
                    { borderColor: now ? pal.accent : pal.line },
                  ]}
                >
                  <Text
                    style={[
                      styles.numText,
                      { color: now ? pal.accent : pal.muted },
                    ]}
                  >
                    {j}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Scaled style={[styles.name, { color: pal.text }]}>
                    Juz {j}
                  </Scaled>
                  <Scaled
                    style={[
                      styles.meta,
                      { color: now ? pal.accent : pal.muted },
                    ]}
                  >
                    {now ? "You’re here · " : ""}Starts at {label(s, a)} · page{" "}
                    {pageOf(s, a)}
                  </Scaled>
                </View>
                <Text style={[styles.ar, { color: pal.muted, fontSize: 18 }]}>
                  {arabicNumber(j)}
                </Text>
              </Pressable>
            );
          }}
        />
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled">{header}</ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 4 },
  tabTitle: { fontFamily: fonts.read, fontSize: 36, letterSpacing: -0.6 },
  root: { flex: 1 },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontFamily: fonts.uiBold, fontSize: 22, letterSpacing: -0.3 },
  x: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cont: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },
  contEyebrow: { fontFamily: fonts.uiBold, fontSize: 10.5, letterSpacing: 1.1 },
  seg: { flexDirection: "row", borderRadius: 12, padding: 3 },
  segBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 36,
    borderRadius: 9,
    shadowColor: "#000",
    shadowOpacity: 0,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  segText: { fontFamily: fonts.uiSemi, fontSize: 14 },
  search: {
    fontFamily: fonts.ui,
    fontSize: 16,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  goBtn: {
    borderRadius: 10,
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  goText: { fontFamily: fonts.uiBold, fontSize: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: { fontFamily: fonts.uiSemi, fontSize: 13 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tick: { position: 'absolute', right: -3, bottom: -3, width: 15, height: 15, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  num: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  numText: { fontFamily: fonts.uiSemi, fontSize: 12 },
  name: { fontFamily: fonts.uiSemi, fontSize: 16 },
  meta: { fontFamily: fonts.ui, fontSize: 13 },
  ar: { fontFamily: fonts.arabic, fontSize: 20 },
});
