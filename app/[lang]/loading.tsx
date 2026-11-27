'use client';
import { useTranslations } from '@/components/locale-provider';
export default function Loading() {
  const t = useTranslations();
  return (
    <p className="py-12 text-center text-sm text-muted" role="status">
      {t.loading}
    </p>
  );
}
