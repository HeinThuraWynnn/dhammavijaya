import GlassButton from './GlassButton';
import IconButton from './IconButton';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Linking, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors, spacing, touchTargets, typography, type YouTubeTalk } from '@repo/shared';

// The YouTube embed needs a visible viewport of at least 200 × 200.
const minPlayerSize = 200;
const expandedWidth = 560;
const dockedWidth = 300;

export default function TalkPlayer({ talk, my, close, minimized, onMinimize, onNote }: { talk: YouTubeTalk; my: boolean; close: () => void; minimized: boolean; onMinimize: () => void; onNote: () => void }) {
  const [started, setStarted] = useState(true);
  const [error, setError] = useState(false);
  const [linkError, setLinkError] = useState(false);
  const { width, height } = useWindowDimensions();
  const id = encodeURIComponent(talk.youtube_id);
  const list = talk.kind === 'channel' ? 'UU' + id.slice(2) : id;
  const embed = talk.kind === 'video' ? id + '?' : 'videoseries?list=' + list + '&';
  const original = { video: 'watch?v=', playlist: 'playlist?list=', channel: 'channel/' }[talk.kind] + id;
  const source = useMemo(() => ({
    uri: 'https://www.youtube-nocookie.com/embed/' + embed + 'playsinline=1&autoplay=1',
    headers: { Referer: 'https://org.dhammavijaya.mobile/' },
  }), [embed]);

  useEffect(() => {
    if (minimized) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onMinimize();
      return true;
    });
    return () => subscription.remove();
  }, [minimized, onMinimize]);

  const resizeLabel = minimized ? (my ? 'ချဲ့ရန်' : 'Expand') : (my ? 'ချုံ့ရန်' : 'Minimize');
  const closeLabel = my ? 'ပိတ်ရန်' : 'Close';
  const playLabel = error ? (my ? 'ပြန်စမ်းမည်' : 'Retry') : (my ? 'တရားနာမယ်' : 'Play talk');
  const cardWidth = Math.min(width - 2 * spacing[3], minimized ? dockedWidth : expandedWidth);
  const videoWidth = cardWidth - 2 * spacing[2];
  const videoSize = [styles.video, { height: Math.max(minPlayerSize, Math.min(videoWidth * 9 / 16, height - 185)) }];

  function start() {
    setError(false);
    setStarted(true);
  }

  function openOnYouTube() {
    setLinkError(false);
    void Linking.openURL('https://www.youtube.com/' + original).catch(() => setLinkError(true));
  }

  return <View style={minimized ? styles.dock : styles.overlay} accessibilityViewIsModal={!minimized}>
    <View style={[styles.card, minimized && styles.dockCard]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" numberOfLines={minimized ? 1 : 2} style={styles.title}>{talk.title}</Text>
        <IconButton icon={minimized ? 'expand' : 'minimize'} label={resizeLabel} onPress={onMinimize} />
        <IconButton icon="close" label={closeLabel} onPress={close} />
      </View>
      {started && !error ? <View style={videoSize}>
        <WebView source={source} allowsInlineMediaPlayback allowsFullscreenVideo
          mediaPlaybackRequiresUserAction={false} onError={() => setError(true)} />
      </View> :
        <GlassButton accessibilityRole="button" onPress={start} style={[styles.preview, !minimized && videoSize]}>
          <Text style={styles.play}>▶ {playLabel}</Text>
        </GlassButton>}
      {error && <Text style={styles.notice} accessibilityRole="alert">{my ? 'ဖွင့်၍ မရပါ။' : 'Unable to open the talk.'}</Text>}
      {(!minimized || error) && <View style={styles.actions}>
        <IconButton icon="youtube" label={my ? 'YouTube တွင် ဖွင့်ရန်' : 'Open on YouTube'} style={styles.externalLink} onPress={openOnYouTube} />
        <IconButton icon="note" label={my ? 'မှတ်စုရေးရန်' : 'Add note'} style={styles.externalLink} onPress={onNote} />
      </View>}
      {linkError && <Text style={styles.notice} accessibilityRole="alert">{my ? 'YouTube ကို ဖွင့်၍ မရပါ။' : 'Unable to open YouTube.'}</Text>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0, right: 0, bottom: 0, left: 0,
    zIndex: 20,
    padding: spacing[3],
    paddingBottom: spacing[8],
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: colors.bgOverlay,
  },
  dock: { paddingHorizontal: spacing[3] },
  card: {
    width: '100%',
    maxWidth: expandedWidth,
    padding: spacing[2],
    gap: spacing[2],
    backgroundColor: colors.bgPlayer,
    borderRadius: 14,
  },
  dockCard: { maxWidth: dockedWidth, alignSelf: 'flex-end', elevation: 6, boxShadow: '0 3px 10px rgba(0,0,0,0.22)' },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  title: { ...typography.bodySmall, flex: 1, color: colors.inkInverse, fontWeight: '600', paddingLeft: spacing[1] },
  iconButton: { width: touchTargets.min, minHeight: touchTargets.min, alignItems: 'center', justifyContent: 'center' },
  iconText: { color: colors.inkInverse, fontSize: 23, lineHeight: 28 },
  video: { width: '100%', backgroundColor: '#000' },
  preview: { minHeight: touchTargets.min, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentPrimary },
  play: { ...typography.body, color: colors.inkInverse, fontWeight: '600' },
  notice: { ...typography.bodySmall, color: colors.inkInverse, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: spacing[2] },
  externalLink: { flex: 1 },
});
