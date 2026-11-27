'use client';
import { useTranslations } from '@/components/locale-provider';
import { format } from '@/lib/i18n';
import { Button } from '@/components/button';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { retryMail, type ActionResult } from '@/lib/actions';
import { Feedback } from './ui';

export function DeliveryStatus({ pending }: { pending: number }) {
  const t = useTranslations();
  const [busy, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult>({});
  const router = useRouter();
  return (
    <div>
      <div className="flex flex-wrap gap-3 items-center">
        <p className="text-sm text-muted" role="status">
          {pending
            ? format(t.pendingCount, { count: pending })
            : t.invitationsSent}
        </p>
        <Button disabled={busy} onClick={() => router.refresh()}>
          {t.refreshStatus}
        </Button>
        {pending > 0 && (
          <Button
            disabled={busy}
            onClick={() =>
              startTransition(async () => {
                try {
                  setResult(await retryMail());
                  router.refresh();
                } catch {
                  setResult({
                    error: t.deliveryFailed,
                  });
                }
              })
            }
          >
            {busy ? t.sending : t.retryDelivery}
          </Button>
        )}
      </div>
      <Feedback {...result} />
    </div>
  );
}
