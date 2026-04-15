'use client';

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { toast } from 'sonner';
import { ApiClient } from '../lib/api';
import { loadFrontendSettings } from '../lib/settings';
import { connectWebsocket, type RealtimeClient } from '../lib/realtime';
import type { CycleViewerEvent } from '../lib/models';

export interface CycleViewerState {
  tenantId: string;
  workspaceId: string;
  cycleSessionId?: string;
  progressPct: number;
  status: 'idle' | 'running' | 'completed' | 'failed';
  streamTopic?: string;
  events: CycleViewerEvent[];
  isLoading: boolean;
  lastUpdatedAt?: string;
  startDemoCycle: (input: {
    onboardingSessionId: string;
    tenantId?: string;
    workspaceId?: string;
  }) => Promise<{ cycleSessionId: string; streamTopic: string }>;
  loadEvents: (cycleSessionId: string) => Promise<CycleViewerEvent[]>;
  reset: () => void;
  attachStream: (topic: string) => void;
}

const api = new ApiClient();
const runtime = loadFrontendSettings();
let client: RealtimeClient | undefined;
let unsubscribeTopic: { unsubscribe: () => void } | undefined;

function ensureClient(): RealtimeClient {
  if (!client) {
    client = connectWebsocket(runtime.websocketUrl, {
      sseUrl: runtime.sseUrl
    });
  }

  return client;
}

function addEvent(event: CycleViewerEvent, state: CycleViewerState): Partial<CycleViewerState> {
  if (state.events.some((item) => item.id === event.id)) {
    return {};
  }

  const events = [...state.events, event].sort(
    (left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt)
  );

  if (event.type === 'fallback_alert' && typeof window !== 'undefined') {
    toast.warning(event.message);
  }

  return {
    tenantId: event.tenantId,
    workspaceId: event.workspaceId,
    cycleSessionId: event.cycleSessionId,
    status:
      event.type === 'completed'
        ? 'completed'
        : event.severity === 'critical'
          ? 'failed'
          : 'running',
    progressPct: Math.max(state.progressPct, event.progressPct),
    events,
    lastUpdatedAt: event.createdAt,
    isLoading: false
  };
}

export const useCycleViewerStore = create<CycleViewerState>()(
  devtools(
    persist(
      (set, get) => ({
        tenantId: '',
        workspaceId: '',
        cycleSessionId: undefined,
        progressPct: 0,
        status: 'idle',
        streamTopic: undefined,
        events: [],
        isLoading: false,
        lastUpdatedAt: undefined,
        attachStream: (topic) => {
          if (unsubscribeTopic) {
            unsubscribeTopic.unsubscribe();
            unsubscribeTopic = undefined;
          }

          const realtime = ensureClient();
          unsubscribeTopic = realtime.subscribe(topic, (event) => {
            const payload = event.payload as unknown as CycleViewerEvent;
            if (!payload || typeof payload !== 'object') {
              return;
            }

            set((state) => addEvent(payload, state));
          });
        },
        startDemoCycle: async (input) => {
          set({ isLoading: true, status: 'running', events: [] });

          const started = await api.post<{
            cycleSessionId: string;
            tenantId: string;
            workspaceId: string;
            status: 'running';
          }>('/v1/onboarding/demo-cycle', {
            onboardingSessionId: input.onboardingSessionId
          });

          const streamTopic = `cycle.${started.cycleSessionId}`;
          get().attachStream(streamTopic);

          set({
            tenantId: input.tenantId ?? started.tenantId,
            workspaceId: input.workspaceId ?? started.workspaceId,
            cycleSessionId: started.cycleSessionId,
            streamTopic,
            progressPct: 0,
            status: 'running',
            events: [],
            isLoading: false,
            lastUpdatedAt: new Date().toISOString()
          });

          await api.post('/v1/onboarding/demo-cycle/stream', {
            cycleSessionId: started.cycleSessionId
          });

          return {
            cycleSessionId: started.cycleSessionId,
            streamTopic
          };
        },
        loadEvents: async (cycleSessionId) => {
          const payload = await api.get<{
            items: CycleViewerEvent[];
            status: 'running' | 'completed';
          }>(
            `/v1/onboarding/demo-cycle/events?cycleSessionId=${encodeURIComponent(cycleSessionId)}`
          );

          for (const event of payload.items) {
            set((state) => addEvent(event, state));
          }

          if (payload.status === 'completed') {
            set((state) => ({
              status: 'completed',
              progressPct: Math.max(state.progressPct, 100),
              isLoading: false,
              lastUpdatedAt: new Date().toISOString()
            }));
          }

          return payload.items;
        },
        reset: () => {
          if (unsubscribeTopic) {
            unsubscribeTopic.unsubscribe();
            unsubscribeTopic = undefined;
          }

          set((state) => ({
            tenantId: state.tenantId,
            workspaceId: state.workspaceId,
            cycleSessionId: undefined,
            streamTopic: undefined,
            progressPct: 0,
            status: 'idle',
            events: [],
            isLoading: false,
            lastUpdatedAt: new Date().toISOString()
          }));
        }
      }),
      {
        name: 'ao-cycle-viewer-store',
        partialize: (state) => ({
          tenantId: state.tenantId,
          workspaceId: state.workspaceId,
          cycleSessionId: state.cycleSessionId,
          progressPct: state.progressPct,
          status: state.status,
          streamTopic: state.streamTopic,
          events: state.events,
          lastUpdatedAt: state.lastUpdatedAt
        })
      }
    ),
    {
      name: 'CycleViewerStore'
    }
  )
);

export const cycleViewerStore = {
  getState: useCycleViewerStore.getState,
  subscribe: useCycleViewerStore.subscribe,
  startDemoCycle: async (input: {
    onboardingSessionId: string;
    tenantId?: string;
    workspaceId?: string;
  }): Promise<{ cycleSessionId: string; streamTopic: string }> =>
    useCycleViewerStore.getState().startDemoCycle(input),
  loadEvents: async (cycleSessionId: string): Promise<CycleViewerEvent[]> =>
    useCycleViewerStore.getState().loadEvents(cycleSessionId),
  reset: (): void => useCycleViewerStore.getState().reset()
};
