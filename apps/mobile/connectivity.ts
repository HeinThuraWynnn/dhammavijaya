import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

export type ConnectivityStatus = 'UNKNOWN' | 'ONLINE' | 'DEGRADED' | 'OFFLINE' | 'SERVER_UNAVAILABLE';
export type ConnectivitySnapshot = { status: ConnectivityStatus; deviceConnected: boolean | null; internetReachable: boolean | null; checkedAt: number };
type Listener = (snapshot: ConnectivitySnapshot) => void;

let snapshot: ConnectivitySnapshot = { status: 'UNKNOWN', deviceConnected: null, internetReachable: null, checkedAt: 0 };
const listeners = new Set<Listener>();
let activeCheck: Promise<ConnectivitySnapshot> | undefined;
let unsubscribe: (() => void) | undefined;

function publish(state: NetInfoState, status: ConnectivityStatus = state.isConnected === false ? 'OFFLINE' :
  state.isInternetReachable === false ? 'DEGRADED' : state.isInternetReachable === true ? 'ONLINE' : 'UNKNOWN') {
  snapshot = { status, deviceConnected: state.isConnected, internetReachable: state.isInternetReachable, checkedAt: Date.now() };
  for (const listener of listeners) listener(snapshot);
}

export const connectivity = {
  current: () => snapshot,
  subscribe(listener: Listener) {
    listeners.add(listener);
    listener(snapshot);
    if (!unsubscribe) unsubscribe = NetInfo.addEventListener(state => publish(state));
    return () => {
      listeners.delete(listener);
      if (!listeners.size) { unsubscribe?.(); unsubscribe = undefined; }
    };
  },
  async check(apiUrl: string, timeoutMs = 3500): Promise<ConnectivitySnapshot> {
    if (activeCheck) return activeCheck;
    activeCheck = (async () => {
      const state = await NetInfo.fetch();
      if (state.isConnected === false || state.isInternetReachable === false) {
        publish(state, 'OFFLINE');
        return snapshot;
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(apiUrl, { method: 'HEAD', signal: controller.signal });
        publish(state, response.ok ? 'ONLINE' : 'SERVER_UNAVAILABLE');
      } catch {
        publish(state, controller.signal.aborted ? 'DEGRADED' : 'SERVER_UNAVAILABLE');
      } finally { clearTimeout(timeout); }
      return snapshot;
    })().finally(() => { activeCheck = undefined; });
    return activeCheck;
  },
  reportApiFailure(statusCode?: number, timedOut = false) {
    if (statusCode === 401 || statusCode === 403) return snapshot;
    const status: ConnectivityStatus = timedOut ? 'DEGRADED' : 'SERVER_UNAVAILABLE';
    snapshot = { ...snapshot, status, checkedAt: Date.now() };
    for (const listener of listeners) listener(snapshot);
    return snapshot;
  },
};
