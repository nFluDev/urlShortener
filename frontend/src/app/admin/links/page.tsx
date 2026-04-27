'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';
import { timeAgo, truncate } from '@/lib/utils';
import { Search, Trash2, Loader2, ExternalLink, Lock, Clock, MousePointer } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

function formatNumber(n: number) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return String(n);
}

export default function AdminLinksPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; code: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'links', page, search],
    queryFn: () =>
      adminApi.links({ page, limit: 25, search: search || undefined }).then((r) => r.data.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteLink(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'links'] });
      setDeleteConfirm(null);
      toast.success('Link deactivated');
    },
    onError: (err: any) => toast.error(err.message),
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
          All Links
        </h1>
        <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
          {data?.total || 0} total
        </span>
      </div>

      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
          style={{ color: 'var(--text-muted)' }}
        />
        <input
          className="input-base pl-10"
          placeholder="Search by URL, code, title..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <div className="card !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                {['Link / URL', 'Short Code', 'Owner', 'Clicks', 'Created', 'Actions'].map((h, i) => (
                  <th
                    key={h}
                    className={`text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider ${i >= 3 && i <= 4 ? 'hidden lg:table-cell' : i === 2 ? 'hidden md:table-cell' : ''}`}
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data?.links?.map((link: any, i: number) => (
                <motion.tr
                  key={link.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.02 }}
                  className="transition-colors"
                  style={{ borderTop: '1px solid var(--glass-border)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--table-hover)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                >
                  <td className="px-5 py-3">
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate max-w-[220px]" style={{ color: 'var(--text-primary)' }}>
                        {link.title || truncate(link.originalUrl, 35)}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {link.hasPassword && <Lock className="w-3 h-3 text-amber-400" />}
                        {link.expiresAt && (
                          <span
                            className="text-xs flex items-center gap-0.5"
                            style={{ color: new Date(link.expiresAt) < new Date() ? '#f87171' : 'var(--text-muted)' }}
                          >
                            <Clock className="w-3 h-3" />
                            {new Date(link.expiresAt) < new Date() ? 'Expired' : timeAgo(link.expiresAt)}
                          </span>
                        )}
                        <a
                          href={link.originalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs flex items-center gap-0.5 hover:underline truncate max-w-[160px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                          {truncate(link.originalUrl, 30)}
                        </a>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <span className="font-mono text-xs px-2 py-1 rounded-lg" style={{ background: 'var(--glass-bg)', color: '#818cf8' }}>
                      {link.customAlias || link.shortCode}
                    </span>
                  </td>
                  <td className="px-5 py-3 hidden md:table-cell">
                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      @{link.user?.username || '—'}
                    </span>
                  </td>
                  <td className="px-5 py-3 hidden lg:table-cell">
                    <span className="flex items-center gap-1 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      <MousePointer className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                      {formatNumber(link.totalClicks || 0)}
                    </span>
                  </td>
                  <td className="px-5 py-3 hidden lg:table-cell">
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {timeAgo(link.createdAt)}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <button
                      onClick={() =>
                        setDeleteConfirm({ id: link.id, code: link.customAlias || link.shortCode })
                      }
                      className="p-1.5 rounded-lg transition-colors"
                      style={{ color: 'var(--text-muted)' }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.12)';
                        (e.currentTarget as HTMLButtonElement).style.color = '#f87171';
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLButtonElement).style.background = '';
                        (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)';
                      }}
                      title="Deactivate link"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>

          {isLoading && (
            <div className="py-12 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} />
            </div>
          )}
          {!isLoading && !data?.links?.length && (
            <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No links found
            </div>
          )}
        </div>

        {data?.pages > 1 && (
          <div
            className="flex items-center justify-between px-5 py-3"
            style={{ borderTop: '1px solid var(--glass-border)' }}
          >
            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Page {page} of {data.pages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                disabled={page === data.pages}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'var(--overlay-bg)', backdropFilter: 'blur(4px)' }}
        >
          <div className="w-full max-w-sm card">
            <h2 className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              Deactivate Link?
            </h2>
            <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
              <span className="font-mono px-1.5 py-0.5 rounded" style={{ background: 'var(--glass-bg)', color: '#818cf8' }}>
                {deleteConfirm.code}
              </span>
              {' '}will stop redirecting.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteConfirm.id)}
                disabled={deleteMutation.isPending}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium text-sm"
                style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171', border: '1px solid rgba(239,68,68,0.25)' }}
              >
                {deleteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Deactivate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
