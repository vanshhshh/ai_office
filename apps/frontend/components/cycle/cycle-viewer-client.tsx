'use client';

import { useEffect, useState } from 'react';
import { useCycleViewerStore } from '../../store/cycleViewerStore';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

export function CycleViewerClient(): JSX.Element {
  const {
    cycleSessionId,
    progressPct,
    status,
    events,
    isLoading,
    attachStream,
    loadEvents,
    reset
  } = useCycleViewerStore();

  const [sessionInput, setSessionInput] = useState('');

  useEffect(() => {
    if (cycleSessionId) {
      setSessionInput(cycleSessionId);
    }
  }, [cycleSessionId]);

  async function watchSession(): Promise<void> {
    const sessionId = sessionInput.trim();
    if (!sessionId) {
      return;
    }

    attachStream(`cycle.${sessionId}`);
    await loadEvents(sessionId);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-72 flex-1 space-y-1">
          <Label htmlFor="cycle-session-id">Cycle Session ID</Label>
          <Input
            id="cycle-session-id"
            placeholder="cycle-..."
            value={sessionInput}
            onChange={(event) => setSessionInput(event.target.value)}
          />
        </div>
        <Button onClick={() => void watchSession()} disabled={isLoading}>Watch Session</Button>
        <Button variant="outline" onClick={reset}>Reset</Button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span>Status: {status}</span>
          <span>{progressPct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[hsl(var(--secondary))/0.65]">
          <div className="h-full rounded-full bg-[hsl(var(--primary))]" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <div className="max-h-96 overflow-auto rounded-lg border border-[hsl(var(--border))] bg-black/80 p-3 font-mono text-xs text-slate-100">
        {events.length === 0 ? (
          <p>No events yet.</p>
        ) : (
          <ul className="space-y-1">
            {events.map((event) => (
              <li key={event.id}>
                [{new Date(event.createdAt).toLocaleTimeString()}] [{event.type}] {event.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}