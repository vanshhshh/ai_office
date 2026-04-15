export interface BrowserRuntimeAgent {
  id: string;
  name: string;
  autonomyLevel: 4;
}

export function buildAgent(): BrowserRuntimeAgent {
  return {
    id: 'browser-runtime',
    name: 'Browser Runtime Worker',
    autonomyLevel: 4
  };
}
