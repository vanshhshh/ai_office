const state = new Map<string, unknown>();

export function setShortTermState(key: string, value: unknown): void {
  state.set(key, value);
}

export function getShortTermState<T>(key: string): T | undefined {
  return state.get(key) as T | undefined;
}
