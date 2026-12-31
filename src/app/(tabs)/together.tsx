import { PARKED } from '@/lib/launch';
import { MeButton } from '@/components/MeButton';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Scaled } from '@/components/Scaled';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useExplain } from '@/components/Explain';
import { Group, Row, Section, Tile, TileGrid } from '@/components/List';
import { ART } from '@/lib/art';
import { useAccount } from '@/lib/account';
import { flushUmmah, UmmahStats, ummahStats } from '@/lib/together-more';
import { fonts, mix, usePalette } from '@/lib/theme';

/** The Together tab: reading as a family, stories for children, and the community. */import { useTabBarSpace } from '@/components/TabBar';
import { SkyWash } from '@/components/SkyWash';
import { Flourish } from '@/components/Gold';

export default function TogetherTab() {
  const pal = usePalette();
  const insets = useSafeAreaInsets();
  const barSpace = useTabBarSpace();
  // On the narrowest phones "week · 1 today" may break after the dot, so "today" is never split in two.
  const narrow = useWindowDimensions().width < 360;
  const router = useRouter();
  const acct = useAccount();
  const signedIn = acct.status === 'signedIn';
  const [explain, explainSheet] = useExplain(pal);
  const [stats, setStats] = useState<UmmahStats | null>(null);
  useFocusEffect(
    useCallback(() => {
      flushUmmah();
      const t = setTimeout(() => ummahStats().then(setStats), 600);
      return () => clearTimeout(t);
    }, []),
  );
  const needs = (why: string, go: () => void) => () => (signedIn ? go() : router.push({ pathname: '/signin', params: { why } }));

  return (
    <View style={[styles.root, { backgroundColor: pal.bg }]}>
      <SkyWash pal={pal} />
      <View style={[styles.head, { paddingTop: insets.top + 12 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[styles.title, { color: pal.text }]}>Together</Text>
          <MeButton />
        </View>
        <Flourish pal={pal} />
        <Text style={[styles.lead, { color: pal.muted }]}>The Quran with the people you love, and an ummah that reminds each other.</Text>
      </View>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: barSpace + 20 }]}>
        <View style={[styles.ummah, { backgroundColor: pal.bold && pal.dark ? pal.pop.violet : '#1F6E52' }]} accessibilityRole="summary">
          <Image source={ART.globe} style={styles.ummahArt} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Text style={[styles.ummahEyebrow, { color: 'rgba(255,255,255,0.8)' }]}>THE UMMAH, READING TOGETHER</Text>
          {stats && stats.week > 0 ? (
            <>
              <Text style={[styles.ummahBig, { color: '#FFFFFF' }]}>{stats.week.toLocaleString('en-GB')}</Text>
              <Scaled style={[styles.ummahSub, { color: '#FFFFFF' }]}>{stats.week === 1 ? 'ayah' : 'ayat'} read on Munib this{stats.today ? `\u00A0week\u00A0·${narrow ? ' ' : '\u00A0'}${stats.today.toLocaleString('en-GB')}\u00A0today` : ' week'}</Scaled>
            </>
          ) : (
            <Scaled style={[styles.ummahSub, { color: '#FFFFFF' }]}>Every ayah you read adds to everyone’s total.</Scaled>
          )}
          <Scaled style={[styles.ummahNote, { color: 'rgba(255,255,255,0.78)' }]}>Only the total is counted, never who read what.</Scaled>
          <Pressable onPress={() => explain('ummah')} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'flex-start', marginTop: 4 }}>
            <Scaled style={[styles.ummahNote, { color: '#FFFFFF', textDecorationLine: 'underline', marginTop: 0 }]}>What is the ummah?</Scaled>
          </Pressable>
        </View>

        <TileGrid>
          <Tile pal={pal} colour={pal.pop.emerald} art="crescent" paint="dunes" title="Ramadan together" sub="A juz a day" onPress={needs('circle', () => router.push({ pathname: '/circle', params: { kind: 'ramadan' } }))} />
          <Tile pal={pal} colour={pal.pop.amber} art="star8" paint="garden" title="Family circle" sub="One ayah a day, shared" onPress={needs('circle', () => router.push({ pathname: '/circle', params: { kind: 'family' } }))} />
        </TileGrid>
        <TileGrid>
          <Tile pal={pal} colour={pal.pop.rose} art="hands" paint="olive" title="Ask for dua" sub="Pray for each other" onPress={() => router.push('/dua-requests')} onInfo={() => explain('duaothers')} />
          <Tile pal={pal} colour={pal.pop.sky} art="moon" paint="night" title="Bedtime stories" sub="True stories for children" onPress={() => router.push('/stories')} />
        </TileGrid>

        <Section pal={pal} title="Family" />
        <Group pal={pal}>
          <Row pal={pal} icon="people" title="Read together" sub="Finish the whole Quran as a family, a part (juz) each, or in memory of someone" onPress={needs('together', () => router.push('/together'))} onInfo={() => explain('khatm')} />
          <Row pal={pal} icon="hands" title="A gathering of dua" sub={PARKED.voice ? 'For someone who has passed away. Munib shows each dua with their name for one of you to read, and everyone says Ameen' : 'For someone who has passed away. Munib leads the dua with their name, and everyone says Ameen'} onPress={() => router.push('/gathering')} divider />
        </Group>

        <Section pal={pal} title="Community" />
        <Group pal={pal}>
          <Row pal={pal} icon="pen" title="Create a post" sub="A benefit, a reminder or a short video. Every post is checked first." onPress={needs('post', () => router.push('/post'))} />
          <Row pal={pal} icon="search" title="Find people" sub="Follow people who share reminders" onPress={needs('profile', () => router.push({ pathname: '/search', params: { tab: 'people' } }))} divider />
          {signedIn && !!acct.userId && <Row pal={pal} icon="user" title="Your profile" sub="Your posts, followers and who you follow" onPress={() => router.push(`/profile/${acct.userId}`)} divider />}
        </Group>
        <View style={{ height: 8 }} />
        <Text style={[styles.note, { color: pal.muted }]}>Posts from people you follow show first in For you on Home.</Text>
      </ScrollView>
      {explainSheet}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  head: { paddingHorizontal: 20, paddingBottom: 6, gap: 6 },
  title: { fontFamily: fonts.read, fontSize: 36, letterSpacing: -0.6 },
  lead: { fontFamily: fonts.read, fontSize: 15.5, lineHeight: 22 },
  body: { padding: 16, gap: 12, paddingBottom: 30 },
  ummah: { borderRadius: 24, padding: 18, gap: 4, overflow: 'hidden', paddingRight: 110 },
  ummahArt: { position: 'absolute', right: -26, top: 14, width: 138, height: 138 },
  ummahEyebrow: { fontFamily: fonts.uiBold, fontSize: 11, letterSpacing: 1.2 },
  ummahBig: { fontFamily: fonts.uiBold, fontSize: 40, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  ummahSub: { fontFamily: fonts.uiSemi, fontSize: 15.5, lineHeight: 21 },
  ummahNote: { fontFamily: fonts.ui, fontSize: 12, marginTop: 6 },
  note: { fontFamily: fonts.ui, fontSize: 13, lineHeight: 18, paddingHorizontal: 4 },
});
