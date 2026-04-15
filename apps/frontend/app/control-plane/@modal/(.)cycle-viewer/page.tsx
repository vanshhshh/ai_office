'use client';

import { useRouter } from 'next/navigation';
import { CycleViewerClient } from '../../../../components/cycle/cycle-viewer-client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '../../../../components/ui/dialog';

export default function CycleViewerModalRoute(): JSX.Element {
  const router = useRouter();

  return (
    <Dialog open onOpenChange={() => router.back()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Cycle Viewer</DialogTitle>
          <DialogDescription>Intercepted modal route for quick cycle session triage.</DialogDescription>
        </DialogHeader>
        <CycleViewerClient />
      </DialogContent>
    </Dialog>
  );
}