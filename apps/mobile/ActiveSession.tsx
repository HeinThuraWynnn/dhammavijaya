import GlassButton from './GlassButton';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Modal, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, radii, remainingSeconds, sessionDurationMs, sessionMeritSeeds, sessionProgress, spacing, touchTargets, typography } from '@repo/shared';
import type { ActiveSession as ActiveSessionModel, LotusSeed, PracticeSession } from '@repo/shared';

const RING_SIZE = 228;
const RING_STROKE = 6;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export interface SessionLabels {
  sitting: string;
  walking: string;
  minute: string;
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
  meritRecorded: string;
  returnToToday: string;
  viriya: string;
  sati: string;
  samadhi: string;
}

export function formatSessionMinutes(ms: number, labels: Pick<SessionLabels, 'minute' | 'underMinute'>) {
  if (ms < 60_000) return labels.underMinute;
  return `${Math.floor(ms / 60_000)} ${labels.minute}`;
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
  onConfirmStop: () => Promise<void>;
}) {
  const [tick, setTick] = useState(() => ({
    seconds: remainingSeconds(session, Date.now()),
    progress: sessionProgress(session, Date.now()),
    elapsedMs: Math.max(0, Date.now() - session.startedAt),
  }));
  const [confirmVisible, setConfirmVisible] = useState(false);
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
          <Text style={styles.clock}>{clock}</Text>
        </View>
      </View>

      <Text style={styles.hint}>{labels.activeHint}</Text>

      <GlassButton
        accessibilityRole="button"
        disabled={busy}
        onPress={() => setConfirmVisible(true)}
        style={({ pressed }) => [styles.stopButton, (busy || pressed) && styles.dimmed]}
      >
        <Text style={styles.stopButtonText}>{labels.stop}</Text>
      </GlassButton>

      <Modal
        transparent
        visible={confirmVisible}
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={() => setConfirmVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.modalTitle}>{labels.stopConfirmTitle}</Text>
            <Text style={styles.modalBody}>{labels.stopConfirmBody}</Text>
            <Text style={styles.modalMeta}>
              {labels.elapsedSoFar}: {formatSessionMinutes(tick.elapsedMs, labels)}
            </Text>
            <View style={styles.modalActions}>
              <GlassButton
                accessibilityRole="button"
                disabled={busy}
                onPress={() => setConfirmVisible(false)}
                style={({ pressed }) => [styles.continueButton, styles.pairedAction, (busy || pressed) && styles.dimmed]}
              >
                <Text style={styles.continueButtonText}>{labels.continueMeditating}</Text>
              </GlassButton>
              <GlassButton
                accessibilityRole="button"
                disabled={busy}
                onPress={() => {
                  setConfirmVisible(false);
                  void onConfirmStop();
                }}
                style={({ pressed }) => [styles.confirmStopButton, styles.pairedAction, (busy || pressed) && styles.dimmed]}
              >
                <Text style={styles.confirmStopButtonText}>{labels.endAndSave}</Text>
              </GlassButton>
            </View>
          </View>
        </View>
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
      <GlassButton accessibilityRole="button" onPress={onReturn} style={({ pressed }) => [styles.continueButton, pressed && styles.dimmed]}>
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
    fontSize: 44,
    lineHeight: 54,
    color: colors.accentPrimary,
    fontWeight: '300',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  hint: { ...typography.caption, color: colors.inkMuted, textAlign: 'center' },
  stopButton: {
    marginTop: 'auto',
    alignSelf: 'center',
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
});
