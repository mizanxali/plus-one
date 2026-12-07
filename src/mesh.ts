// The Offline Protocol mesh: Bluetooth discovery, the public card, profile
// requests, and end-to-end encrypted messages. Everything else in the app
// talks to it through src/net.ts and src/peers.ts.
//
// - Public card: registered as the `offbeat.v1` service; its capabilities
//   carry the card (name, age, who you're here for). Anyone nearby sees it.
// - Full profile (photo, bio, prompts): a `profile` service request, answered
//   only with what the card already promises is public.
// - Likes, chat, contact cards, read receipts and finder grants: MLS-encrypted
//   sendMessage. Every kind travels inside the encrypted body as plain `text`,
//   so a relaying phone can't tell a like from a chat.

import { AppState } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {
  ContentType,
  MessagePriority,
  MeshServices,
  OfflineProtocol,
  requestMeshPermissionsForConfig,
  type IdentityReadyEvent,
  type MeshStoppedByUserEvent,
  type MessageDeliveredEvent,
  type MessageFailedEvent,
  type MessageReceivedEvent,
  type MessageSentEvent,
  type NeighborDiscoveredEvent,
  type PeerRssiEvent,
  type ProtocolConfig,
  type ServiceDiscoveredEvent,
  type ServiceRequestReceivedEvent,
  type ServiceResponseReceivedEvent,
} from '@offline-protocol/mesh-sdk';
import { createStore, storage, useStore } from './store';
import { fromCapabilities, toCapabilities } from './model';
import { CONTENT_TYPE, encodeEnvelope, parseEnvelope, type Envelope } from './wire';
import { receive, reportDelivery, setMeshTransport } from './net';
import { myCard, myProfile, profileStore, settingsStore } from './me';
import { peerStore, sawCard, sawRssi } from './peers';
import { setBatteryLow } from './motion';

export const SERVICE_ID = 'offbeat.v1';
const APP_ID = 'offbeat';
const DISCOVER_EVERY_MS = 10_000;
const REQUEST_TIMEOUT_MS = 30_000;

// The SDK derives this phone's mesh node id from `profile`, so it must be
// unique per install: a shared constant would make every phone the same node.
const meshProfile =
  storage.getString('meshProfile') ??
  (() => {
    const p = 'ob' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    storage.set('meshProfile', p);
    return p;
  })();

const config: ProtocolConfig = {
  appId: APP_ID,
  profile: meshProfile,
  // Android advertises a digest of its address so an iPhone can match it to
  // signal-strength samples despite Android's rotating Bluetooth address.
  transports: { ble: { enabled: true, advertiseNodeHash: true } },
  encryption: {
    enabled: true,
    autoKeyExchange: true,
    storePending: true,
    requireEncryption: true,
    // Service traffic is the public card and profile, which anyone nearby
    // may read; frames are still signed by the sender's identity key.
    // Sealing it would need a session with every stranger first.
    encryptServiceMessages: false,
  },
};

export const protocol = new OfflineProtocol(config);
const services = new MeshServices();

let me = '';

/**
 * starting → on; off when it couldn't start (simulator, permissions denied);
 * stopped when the person tapped Stop on Android's "Mesh Active" notification.
 */
export type MeshState = 'starting' | 'on' | 'off' | 'stopped';
export const meshStateStore = createStore<MeshState>('starting');
export const useMeshState = () => useStore(meshStateStore);

// ---- profile requests -----------------------------------------------------------

type Pending = { resolve: (body: string) => void; reject: (e: Error) => void };
const pending = new Map<string, Pending>();
const early = new Map<string, ServiceResponseReceivedEvent>();

function settle(e: ServiceResponseReceivedEvent) {
  const p = pending.get(e.request_id);
  if (!p) {
    // The response beat sendServiceRequest's promise back to JS.
    early.set(e.request_id, e);
    return;
  }
  pending.delete(e.request_id);
  if (e.status === 'ok') p.resolve(e.body);
  else p.reject(new Error(e.body || e.status));
}

async function request(peer: string, method: string, body = '') {
  const id = await services.sendServiceRequest(peer, SERVICE_ID, method, body);
  return new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('timeout'));
    }, REQUEST_TIMEOUT_MS);
    pending.set(id, {
      resolve: b => {
        clearTimeout(timer);
        resolve(b);
      },
      reject: err => {
        clearTimeout(timer);
        reject(err);
      },
    });
    const got = early.get(id);
    if (got) {
      early.delete(id);
      settle(got);
    }
  });
}

/** What I hand to anyone who asks: my profile, or nothing while hidden. */
function answerProfile(): string {
  if (settingsStore.get().hidden) return 'null';
  const p = myProfile();
  return JSON.stringify(p ?? null);
}

// ---- my card ----------------------------------------------------------------------

let published = '';

/** Registers my card, re-registers it when it changes, or withdraws it. */
async function publish() {
  if (!me) return;
  const card = myCard();
  const hidden = settingsStore.get().hidden;
  const caps = card && !hidden ? toCapabilities(card) : undefined;
  const key = caps ? JSON.stringify(caps) : '';
  if (key === published) return;
  published = key;
  await services.unregisterService(SERVICE_ID).catch(() => {});
  if (caps) await services.registerService(SERVICE_ID, '1', caps);
}

// ---- wiring -------------------------------------------------------------------------

const discover = () => {
  services.discoverServices(SERVICE_ID).catch(() => {});
};

const isLocal = (t: string) => ['ble', 'wifidirect'].includes(t.toLowerCase());

function listen() {
  protocol.on<NeighborDiscoveredEvent>('neighbor_discovered', e => {
    if (isLocal(e.transport)) discover();
  });

  protocol.on<ServiceDiscoveredEvent>('service_discovered', e => {
    if (e.service_id !== SERVICE_ID || e.provider_peer_id === me) return;
    const card = fromCapabilities(e.provider_peer_id, e.capabilities);
    if (card) sawCard(card, e.hop_count);
  });

  // About 4 Hz per direct Bluetooth link. Listening switches the feed on.
  protocol.on<PeerRssiEvent>('peer_rssi', ({ peer_id, rssi }) => {
    if (peerStore.get()[peer_id]) sawRssi(peer_id, rssi);
  });

  protocol.on<ServiceRequestReceivedEvent>('service_request_received', e => {
    if (e.service_id !== SERVICE_ID) return;
    const ok = e.method === 'profile';
    services
      .respondToServiceRequest(
        e.request_id,
        e.sender,
        SERVICE_ID,
        ok ? 'ok' : 'error',
        ok ? answerProfile() : 'unknown method',
      )
      .catch(() => {});
  });

  protocol.on<ServiceResponseReceivedEvent>('service_response_received', e => {
    if (e.service_id === SERVICE_ID) settle(e);
  });

  protocol.on<MessageReceivedEvent>('message_received', e => {
    // Offbeat only ever sends encrypted envelopes under its own content type.
    if (e.content_type !== CONTENT_TYPE || e.encrypted === false) return;
    if (e.app_id && e.app_id !== APP_ID) return;
    if (!e.sender || e.sender === me) return;
    const env = parseEnvelope(e.content);
    if (env) receive(e.sender, env);
  });

  // Android only: the transports are already down when this arrives.
  protocol.on<MeshStoppedByUserEvent>('mesh_stopped_by_user', () => {
    meshStateStore.set('stopped');
  });

  protocol.on<MessageSentEvent>('message_sent', e => reportDelivery(e.message_id, 'sent'));
  protocol.on<MessageDeliveredEvent>('message_delivered', e =>
    reportDelivery(e.message_id, 'delivered'),
  );
  protocol.on<MessageFailedEvent>('message_failed', e => reportDelivery(e.message_id, 'failed'));
}

const PRIORITY: Record<Envelope['k'], MessagePriority> = {
  like: MessagePriority.High,
  unmatch: MessagePriority.High,
  chat: MessagePriority.Medium,
  contact: MessagePriority.High,
  read: MessagePriority.Low,
  find_grant: MessagePriority.High,
  find_revoke: MessagePriority.High,
};

let started: Promise<string> | null = null;

/** Starts the mesh once. Resolves with this phone's off1 address. */
export function startMesh(): Promise<string> {
  started ??= (async () => {
    // Listeners first: the SDK holds inbound messages until someone listens.
    listen();
    meshStateStore.set('starting');
    await requestMeshPermissionsForConfig(config);
    const ready = new Promise<string>(res =>
      protocol.on<IdentityReadyEvent>('identity_ready', e => res(e.address)),
    );
    await protocol.start();
    me = (await protocol.localAddress()) || (await ready);

    setMeshTransport({
      send: (to, env) =>
        protocol.sendMessage({
          recipient: to,
          content: encodeEnvelope(env),
          contentType: ContentType.Text,
          priority: PRIORITY[env.k],
        }),
      fetchProfile: id => request(id, 'profile'),
    });

    await publish();
    const republish = () => {
      publish().catch(() => {});
    };
    profileStore.subscribe(republish);
    settingsStore.subscribe(republish);
    discover();
    setInterval(discover, DISCOVER_EVERY_MS);
    battery();
    meshStateStore.set('on');
    return me;
  })().catch(e => {
    meshStateStore.set('off');
    throw e;
  });
  return started;
}

/** Brings the mesh back after Stop on the Android notification. */
export async function resumeMesh() {
  if (meshStateStore.get() !== 'stopped') return;
  meshStateStore.set('starting');
  try {
    await protocol.start();
    published = '';
    await publish();
    discover();
    meshStateStore.set('on');
  } catch {
    meshStateStore.set('stopped');
  }
}

// ---- battery ------------------------------------------------------------------------

const LOW_BATTERY = 20;

/**
 * The SDK picks relay roles and scan duty cycles from the battery, but it
 * can't read it on iOS, so the app reports it on both platforms. Below 20%
 * (or in the system's low power mode) the app also turns on its own low power
 * mode, which stops the moving background.
 */
function battery() {
  const check = async () => {
    const s = await DeviceInfo.getPowerState().catch(() => null);
    if (!s || s.batteryLevel == null || s.batteryLevel < 0) return;
    const level = Math.round(s.batteryLevel * 100);
    const charging = s.batteryState === 'charging' || s.batteryState === 'full';
    protocol.setBatteryState(level, charging).catch(() => {});
    setBatteryLow(!!s.lowPowerMode || (level < LOW_BATTERY && !charging));
  };
  void check();
  setInterval(check, 60_000);
  AppState.addEventListener('change', st => {
    if (st === 'active') void check();
  });
}
