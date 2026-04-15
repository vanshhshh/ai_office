import {
  enqueueBrowserRuntimeJob,
  getBrowserRuntimeJobSnapshot,
  shutdownBrowserRuntimeWorker,
  startBrowserRuntimeWorker,
  type BrowserRuntimeJobPayload
} from './service';

export const browserRuntimeController = {
  startBrowserRuntimeWorker,
  shutdownBrowserRuntimeWorker,
  getBrowserRuntimeJobSnapshot: (jobId: string) => getBrowserRuntimeJobSnapshot(jobId),
  enqueueBrowserRuntimeJob: (payload: BrowserRuntimeJobPayload) => enqueueBrowserRuntimeJob(payload)
};
