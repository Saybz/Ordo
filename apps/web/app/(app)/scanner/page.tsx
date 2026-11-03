'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { DemoFeatureGate } from '@/components/demo/demo-feature-gate';
import { ScanSession } from '@/components/scan/scan-session';
import { useRefreshShellBadge } from '@/components/shell/app-shell';
import { LoadingScreen } from '@/components/ui/ordo-loader';

export default function ScannerPage() {
  return (
    <DemoFeatureGate>
      <Suspense fallback={<LoadingScreen />}>
        <ScannerContent />
      </Suspense>
    </DemoFeatureGate>
  );
}

function ScannerContent() {
  return <ScannerBody />;
}

function ScannerBody() {
  const router = useRouter();
  const params = useSearchParams();
  const refreshBadge = useRefreshShellBadge();
  const folderId = params.get('folderId')?.trim() || undefined;

  return (
    <ScanSession
      folderId={folderId}
      proposeOnUpload={!folderId}
      onUploaded={() => refreshBadge()}
      onDone={() => {
        if (folderId) {
          router.push(`/folders/${folderId}`);
        } else {
          router.push('/documents');
        }
      }}
    />
  );
}
