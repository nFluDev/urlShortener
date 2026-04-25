'use client';

import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { CreateLinkModal } from '@/components/links/create-link-modal';

export default function NewLinkPage() {
  const router = useRouter();
  const qc = useQueryClient();

  return (
    <div>
      <Link href="/dashboard/links" className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Links
      </Link>
      <CreateLinkModal
        onClose={() => router.push('/dashboard/links')}
        onCreated={() => {
          qc.invalidateQueries({ queryKey: ['links'] });
          router.push('/dashboard/links');
        }}
      />
    </div>
  );
}
