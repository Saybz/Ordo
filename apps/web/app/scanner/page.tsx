'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ScanSession } from '@/components/scan/scan-session';
import { AppShell, useRefreshShellBadge } from '@/components/shell/app-shell';
import { LoadingScreen } from '@/components/ui/ordo-loader';

export default function ScannerPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <ScannerContent />
    </Suspense>
  );
}

function ScannerContent() {
  return (
    <AppShell>
      <ScannerBody />
    </AppShell>
  );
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
