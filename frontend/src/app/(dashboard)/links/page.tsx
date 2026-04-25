'use client';

import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { linksApi } from '@/lib/api';
import { formatNumber, timeAgo, copyToClipboard, truncate } from '@/lib/utils';
import {
  Link2, Copy, Trash2, BarChart2, QrCode, Plus, Search,
  ExternalLink, Lock, Clock, Edit2, Check,
} from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { CreateLinkModal } from '@/components/links/create-link-modal';
import { QRModal } from '@/components/links/qr-modal';
import type { Link as LinkType } from '@/types';

export default function LinksPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [qrLink, setQrLink] = useState<LinkType | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['links', page, search],
    queryFn: () => linksApi.list({ page, limit: 20, search: search || undefined }).then((r) => r.data.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => linksApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['links'] }); toast.success('Link deleted'); },
    onError: (err: any) => toast.error(err.message),
  });

  const handleCopy = async (link: LinkType) => {
    await copyToClipboard(link.shortUrl);
    setCopiedId(link.id);
    toast.success('Copied!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = (link: LinkType) => {
    if (confirm('Delete this link? This cannot be undone.')) {
      deleteMutation.mutate(link.id);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Links</h1>
        <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Link
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          className="input-base pl-10"
          placeholder="Search links..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
      </div>

      {/* Table */}
      <div className="card !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <th className="text-left px-5 py-3 text-slate-400 font-medium">Link</th>
                <th className="text-left px-5 py-3 text-slate-400 font-medium hidden md:table-cell">Short URL</th>
                <th className="text-right px-5 py-3 text-slate-400 font-medium">Clicks</th>
                <th className="text-right px-5 py-3 text-slate-400 font-medium hidden lg:table-cell">Created</th>
                <th className="text-right px-5 py-3 text-slate-400 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {data?.links?.map((link: LinkType, i: number) => (
                  <motion.tr
                    key={link.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-t border-white/5 hover:bg-white/2 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ background: 'rgba(99,102,241,0.1)' }}>
                          <Link2 className="w-4 h-4 text-indigo-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate max-w-[200px]">
                            {link.title || truncate(link.originalUrl, 30)}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {link.hasPassword && <Lock className="w-3 h-3 text-amber-400" />}
                            {link.expiresAt && (
                              <span className={`text-xs ${new Date(link.expiresAt) < new Date() ? 'text-red-400' : 'text-slate-500'}`}>
                                <Clock className="w-3 h-3 inline mr-0.5" />
                                {new Date(link.expiresAt) < new Date() ? 'Expired' : timeAgo(link.expiresAt)}
                              </span>
                            )}
                            {link.tags?.length > 0 && (
                              <span className="text-xs px-1.5 py-0.5 rounded-md"
                                style={{ background: 'rgba(99,102,241,0.1)', color: '#a5b4fc' }}>
                                {link.tags[0]}{link.tags.length > 1 ? ` +${link.tags.length - 1}` : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      <a href={link.shortUrl} target="_blank" rel="noopener noreferrer"
                        className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1 text-xs">
                        {link.shortUrl.replace('https://', '')}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="font-semibold">{formatNumber(link.totalClicks)}</span>
                    </td>
                    <td className="px-5 py-3 text-right hidden lg:table-cell">
                      <span className="text-slate-400 text-xs">{timeAgo(link.createdAt)}</span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => handleCopy(link)} title="Copy"
                          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-slate-400 hover:text-white">
                          {copiedId === link.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        </button>
                        <button onClick={() => setQrLink(link)} title="QR Code"
                          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-slate-400 hover:text-white">
                          <QrCode className="w-4 h-4" />
                        </button>
                        <Link href={`/dashboard/analytics?linkId=${link.id}`} title="Analytics"
                          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-slate-400 hover:text-white">
                          <BarChart2 className="w-4 h-4" />
                        </Link>
                        <button onClick={() => handleDelete(link)} title="Delete"
                          className="p-1.5 rounded-lg hover:bg-red-500/20 transition-colors text-slate-400 hover:text-red-400">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {isLoading && (
            <div className="py-16 text-center text-slate-500">
              <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
            </div>
          )}
          {!isLoading && !data?.links?.length && (
            <div className="py-16 text-center">
              <Link2 className="w-10 h-10 mx-auto mb-3 text-slate-600" />
              <p className="text-slate-400 mb-4">No links found</p>
              <button onClick={() => setShowCreate(true)} className="btn-primary text-sm">
                Create your first link
              </button>
            </div>
          )}
        </div>

        {/* Pagination */}
        {data?.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-white/5">
            <span className="text-sm text-slate-400">{data.total} total</span>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40">Previous</button>
              <button onClick={() => setPage((p) => Math.min(data.pages, p + 1))} disabled={page === data.pages}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {showCreate && <CreateLinkModal onClose={() => setShowCreate(false)} onCreated={() => { qc.invalidateQueries({ queryKey: ['links'] }); setShowCreate(false); }} />}
      {qrLink && <QRModal link={qrLink} onClose={() => setQrLink(null)} />}
    </div>
  );
}
