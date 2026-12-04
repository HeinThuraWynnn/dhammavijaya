import GlassButton from './GlassButton';
import { useState } from 'react';
import { Linking, Modal, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors, typography, type YouTubeTalk } from '@repo/shared';

export default function TalkPlayer({ talk, my, close, minimized, onMinimize }: { talk: YouTubeTalk; my: boolean; close: () => void; minimized: boolean; onMinimize: () => void }) {
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const id = encodeURIComponent(talk.youtube_id);
  const list = talk.kind === 'channel' ? 'UU' + id.slice(2) : id;
  const embed = talk.kind === 'video' ? id + '?' : 'videoseries?list=' + list + '&';
  const original = { video: 'watch?v=', playlist: 'playlist?list=', channel: 'channel/' }[talk.kind] + id;
  const source = { uri: 'https://www.youtube-nocookie.com/embed/' + embed + 'playsinline=1&autoplay=1',
    headers: { Referer: 'https://org.dhammavijaya.mobile/' } };

  if (minimized) return <View style={styles.miniPlayer} accessibilityLabel={my ? 'ယခုဖွင့်နေသည်' : 'Now playing'}>
    <GlassButton accessibilityRole="button" style={styles.miniPlay} onPress={onMinimize}><Text style={styles.miniPlayText}>▶</Text></GlassButton>
    <Text numberOfLines={1} style={styles.miniTitle}>{talk.title}</Text>
    <GlassButton accessibilityRole="button" onPress={close}><Text style={styles.miniClose}>×</Text></GlassButton>
  </View>;

  return <Modal transparent animationType="fade" onRequestClose={onMinimize}>
    <View style={styles.overlay}>
      <View accessibilityViewIsModal style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>{talk.title}</Text>
        {playing && !error ? <WebView source={source} containerStyle={styles.video} allowsInlineMediaPlayback
          allowsFullscreenVideo mediaPlaybackRequiresUserAction={false} onError={() => setError(true)} /> :
          <GlassButton accessibilityRole="button" style={styles.preview} onPress={() => { setError(false); setPlaying(true); }}>
            <Text style={styles.play}>{error ? (my ? 'ပြန်စမ်းမည်' : 'Retry') : (my ? '▶ တရားနာမယ်' : '▶ Play talk')}</Text>
          </GlassButton>}
        {error && <Text style={typography.body} accessibilityRole="alert">{my ? 'ဖွင့်၍ မရပါ။' : 'Unable to open the talk.'}</Text>}
        <View style={styles.actions}>
          <GlassButton accessibilityRole="link" style={styles.action} onPress={() =>
            void Linking.openURL('https://www.youtube.com/' + original).catch(() => setError(true))}>
            <Text style={typography.body}>{my ? 'YouTube တွင် ဖွင့်ရန်' : 'Open on YouTube'}</Text>
          </GlassButton>
          <GlassButton accessibilityRole="button" onPress={onMinimize} style={styles.action}><Text style={typography.body}>{my ? 'ချုံ့ရန်' : 'Minimize'}</Text></GlassButton>
          <GlassButton accessibilityRole="button" onPress={close} style={styles.action}>
            <Text style={typography.body}>{my ? 'ပိတ်ရန်' : 'Close'}</Text>
          </GlassButton>
        </View>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, padding: 12, paddingBottom: 36, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: colors.bgOverlay },
  card: { width: '100%', maxWidth: 560, padding: 12, gap: 8, backgroundColor: colors.bgSurface, borderRadius: 12 },
  title: { color: colors.inkPrimary, fontSize: 17, lineHeight: 34, fontWeight: '600' },
  video: { flex: 0, width: '100%', aspectRatio: 16 / 9 },
  preview: { width: '100%', aspectRatio: 16 / 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgPlayer },
  play: { color: colors.inkInverse, fontSize: 18, lineHeight: 36 },
  actions: { flexDirection: 'row', gap: 6 },
  action: { flex: 1, alignItems: 'center', padding: 6, minHeight: 44, justifyContent: 'center' },
  miniPlayer: { marginHorizontal: 12,  zIndex: 20, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14, backgroundColor: colors.bgPlayer, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, elevation: 8 },
  miniPlay: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentPrimary },
  miniPlayText: { color: colors.inkInverse, fontSize: 18 },
  miniTitle: { ...typography.bodySmall, flex: 1, color: colors.inkInverse, fontWeight: '600' },
  miniClose: { color: colors.inkInverse, fontSize: 26, paddingHorizontal: 8 },
});
