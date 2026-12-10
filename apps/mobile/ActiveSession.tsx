import GlassButton from './GlassButton';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { burmeseNumber, colors, radii, remainingSeconds, sessionDurationMs, sessionMeritSeeds, sessionProgress, spacing, touchTargets, typography } from '@repo/shared';
import type { ActiveSession as ActiveSessionModel, LotusSeed, PracticeSession } from '@repo/shared';

const RING_SIZE = 228;
const RING_STROKE = 6;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export interface SessionLabels {
  sitting: string;
  walking: string;
  minute: string;
  hour: string;
  hours: string;
  hourHalf: string;
  underMinute: string;
  stop: string;
  activeHint: string;
  stopConfirmTitle: string;
  stopConfirmBody: string;
  elapsedSoFar: string;
  continueMeditating: string;
  endAndSave: string;
  completionTitle: string;
  savedTitle: string;
  completedDuration: string;
  sessionType: string;
  discussionNote: string;
  meritRecorded: string;
  returnToToday: string;
  viriya: string;
  sati: string;
  samadhi: string;
}

export function formatSessionMinutes(ms: number, labels: Pick<SessionLabels, 'minute' | 'hour' | 'hours' | 'hourHalf' | 'underMinute'>) {
  if (ms < 60_000) return labels.underMinute;
  const minutes = Math.floor(ms / 60_000);
  const num = (value: number) => labels.minute === 'မိနစ်' ? burmeseNumber(value) : String(value);
  if (minutes === 90) return labels.minute === 'မိနစ်' ? `${num(1)} ${labels.hourHalf}` : labels.hourHalf;
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return remainder
      ? `${num(hours)} ${hours === 1 ? labels.hour : labels.hours} ${num(remainder)} ${labels.minute}`
      : `${num(hours)} ${hours === 1 ? labels.hour : labels.hours}`;
  }
  return `${num(minutes)} ${labels.minute}`;
}

export function ActiveSession({
  session,
  busy,
  labels,
  onComplete,
  onConfirmStop,
}: {
  session: ActiveSessionModel;
  busy: boolean;
  labels: SessionLabels;
  onComplete: () => Promise<void>;
  onConfirmStop: (discussionNote: string) => Promise<void>;
}) {
  const [tick, setTick] = useState(() => ({
    seconds: remainingSeconds(session, Date.now()),
    progress: sessionProgress(session, Date.now()),
    elapsedMs: Math.max(0, Date.now() - session.startedAt),
  }));
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [discussionNote, setDiscussionNote] = useState('');
  const [reduceMotion, setReduceMotion] = useState(false);
  const completingRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (active) setReduceMotion(enabled);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    completingRef.current = false;
    const update = () => {
      const now = Date.now();
      if (now >= session.deadline) {
        setTick({ seconds: 0, progress: 1, elapsedMs: Math.max(0, session.deadline - session.startedAt) });
        if (!completingRef.current) {
          completingRef.current = true;
          setConfirmVisible(false);
          void onCompleteRef.current();
        }
        return;
      }
      const nextSeconds = remainingSeconds(session, now);
      const nextProgress = Math.round(sessionProgress(session, now) * 200) / 200;
      const nextElapsed = Math.max(0, now - session.startedAt);
      setTick(prev => (
        prev.seconds === nextSeconds && prev.progress === nextProgress
          ? prev
          : { seconds: nextSeconds, progress: nextProgress, elapsedMs: nextElapsed }
      ));
    };

    const initial = window.setTimeout(update, 0);
    const interval = setInterval(update, 250);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [session]);

  const clock = [Math.floor(tick.seconds / 60), tick.seconds % 60]
    .map(value => String(value).padStart(2, '0'))
    .join(':');
  const progressValue = reduceMotion ? Math.round(tick.progress * 10) / 10 : tick.progress;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progressValue);

  return (
    <View style={[styles.card, styles.timerCard]}>
      <View style={styles.modePill}>
        <Text style={styles.modePillText}>{labels[session.kind]}</Text>
      </View>

      <View style={styles.ringWrap}>
        <Svg accessible={false} width={RING_SIZE} height={RING_SIZE} viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} style={styles.ringSvg}>
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            stroke={colors.borderSubtle}
            strokeWidth={RING_STROKE}
            fill="none"
          />
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            stroke={colors.accentLotus}
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            fill="none"
          />
        </Svg>
        <View style={styles.ringCenter}>
          <Text style={styles.clock}>{labels.minute === 'မိနစ်' ? clock.replace(/[0-9]/g, digit => burmeseNumber(Number(digit))) : clock}</Text>
        </View>
      </View>

      <Text style={styles.hint}>{labels.activeHint}</Text>

      <GlassButton accessibilityRole="button" disabled={busy} onPress={() => setConfirmVisible(true)} style={styles.stopButton}><Text style={styles.stopButtonText}>{labels.stop}</Text></GlassButton>

      <Modal
        transparent
        visible={confirmVisible}
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={() => setConfirmVisible(false)}
      >
        <KeyboardAvoidingView behavior="padding" style={styles.modalBackdrop}>
          <View style={styles.modalCard} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.modalTitle}>{labels.stopConfirmTitle}</Text>
            <Text style={styles.modalBody}>{labels.stopConfirmBody}</Text>
            <Text style={styles.modalMeta}>
              {labels.elapsedSoFar}: {formatSessionMinutes(tick.elapsedMs, labels)}
            </Text>
            <Text style={styles.discussionLabel}>{labels.discussionNote}</Text>
            <TextInput accessibilityLabel={labels.discussionNote}
              placeholder={labels.minute === 'မိနစ်' ? 'ဆွေးနွေးလိုသည်များ မှတ်သားရန် (မဖြည့်လည်းရသည်)' : 'Add a note to revisit in Dhamma discussion (optional)'}
              placeholderTextColor={colors.inkMuted} multiline scrollEnabled maxLength={3000} value={discussionNote}
              onChangeText={setDiscussionNote} style={styles.discussionInput} />
            <View style={styles.modalActions}>
              <GlassButton accessibilityRole="button" disabled={busy} style={[styles.continueButton, styles.pairedAction]}
                onPress={() => setConfirmVisible(false)}><Text style={styles.continueButtonText}>{labels.continueMeditating}</Text></GlassButton>
              <GlassButton accessibilityRole="button" disabled={busy} style={[styles.confirmStopButton, styles.pairedAction]}
                onPress={() => {
                  setConfirmVisible(false);
                  void onConfirmStop(discussionNote.trim());
                }}><Text style={styles.confirmStopButtonText}>{labels.endAndSave}</Text></GlassButton>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

export function CompletionCard({
  session,
  labels,
  onReturn,
}: {
  session: PracticeSession;
  labels: SessionLabels;
  onReturn: () => void;
}) {
  const durationMs = sessionDurationMs(session);
  const seeds = sessionMeritSeeds(session);
  const seedNames: Partial<Record<LotusSeed, string>> = {
    viriya: labels.viriya,
    sati: labels.sati,
    samadhi: labels.samadhi,
  };

  return (
    <View style={[styles.card, styles.completionCard]}>
      <Text accessibilityRole="header" style={styles.completionTitle}>
        {session.completed ? labels.completionTitle : labels.savedTitle}
      </Text>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>{labels.completedDuration}</Text>
        <Text style={styles.detailValue}>{formatSessionMinutes(durationMs, labels)}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>{labels.sessionType}</Text>
        <Text style={styles.detailValue}>{labels[session.kind]}</Text>
      </View>
        {seeds.length > 0 && (
        <View style={styles.meritNotice}>
            <Text style={styles.meritNoticeTitle}>{labels.meritRecorded}</Text>
          <Text style={styles.meritNoticeSeeds}>{seeds.map(seed => seedNames[seed] ?? seed).join(' · ')}</Text>
        </View>
      )}
      {session.note?.trim() ? <View style={styles.savedNote}>
        <Text style={styles.discussionLabel}>{labels.discussionNote}</Text>
        <Text selectable style={styles.savedNoteText}>{session.note}</Text>
      </View> : null}
      <GlassButton accessibilityRole="button" onPress={onReturn} style={[styles.continueButton, styles.fullWidthAction]}>
        <Text style={styles.continueButtonText}>{labels.returnToToday}</Text>
      </GlassButton>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgSurface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing[5],
    gap: spacing[4],
    alignItems: 'center',
  },
  timerCard: { flexGrow: 1 },
  modePill: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[1],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgCanvas,
  },
  modePillText: { ...typography.bodySmall, color: colors.inkPrimary, fontWeight: '600' },
  ringWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ringSvg: { transform: [{ rotate: '-90deg' }] },
  ringCenter: {
    position: 'absolute',
    inset: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clock: {
    fontSize: 38,
    lineHeight: 68,
    color: colors.accentPrimary,
    fontWeight: '300',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  hint: { ...typography.caption, color: colors.inkMuted, textAlign: 'center' },
  stopButton: {
    marginTop: 'auto',
    alignSelf: 'stretch',
    minHeight: touchTargets.primary,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopButtonText: { ...typography.body, color: colors.inkPrimary, fontWeight: '600' },
  dimmed: { opacity: 0.6 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.bgOverlay,
    justifyContent: 'center',
    padding: spacing[5],
  },
  modalCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing[5],
    gap: spacing[3],
  },
  modalTitle: { ...typography.h2, color: colors.inkPrimary, fontWeight: '700' },
  modalBody: { ...typography.bodySmall, color: colors.inkSecondary },
  modalMeta: { ...typography.bodySmall, color: colors.inkPrimary, fontWeight: '600' },
  discussionLabel: { ...typography.bodySmall, color: colors.inkPrimary, fontWeight: '600' },
  discussionInput: { height: 112, minHeight: 112, maxHeight: 112, padding: spacing[3], borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderControl, backgroundColor: colors.bgCanvas, color: colors.inkPrimary, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: spacing[2], marginTop: spacing[2] },
  continueButton: {
    alignSelf: 'center',
    minHeight: touchTargets.primary,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: radii.md,
    backgroundColor: colors.accentLotusStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonText: { ...typography.body, color: colors.inkInverse, fontWeight: '700' },
  confirmStopButton: {
    alignSelf: 'center',
    minHeight: touchTargets.primary,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.statusDanger,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pairedAction: { flex: 1, minWidth: 0, alignSelf: 'stretch', paddingHorizontal: spacing[2] },
  fullWidthAction: { alignSelf: 'stretch', width: '100%' },
  confirmStopButtonText: { ...typography.body, color: colors.statusDanger, fontWeight: '600' },
  completionCard: {
    alignItems: 'stretch',
    backgroundColor: colors.bgSurface,
    borderColor: colors.accentLotus,
  },
  completionTitle: { ...typography.h2, color: colors.accentLotusStrong, fontWeight: '700' },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing[3],
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  detailLabel: { ...typography.bodySmall, color: colors.inkSecondary },
  detailValue: { ...typography.bodySmall, color: colors.inkPrimary, fontWeight: '700' },
  meritNotice: {
    backgroundColor: colors.bgLotusTint,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing[3],
    gap: spacing[1],
  },
  meritNoticeTitle: { ...typography.bodySmall, color: colors.accentLotusStrong, fontWeight: '600' },
  meritNoticeSeeds: { ...typography.caption, color: colors.inkSecondary },
  savedNote: { gap: spacing[2], backgroundColor: colors.bgCanvas, borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: radii.md, padding: spacing[3] },
  savedNoteText: { ...typography.bodySmall, color: colors.inkSecondary },
});
