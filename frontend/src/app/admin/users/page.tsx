'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
import { Shield, Ban, CheckCircle, Search, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [banModal, setBanModal] = useState<{ userId: string; username: string } | null>(null);
  const [banReason, setBanReason] = useState('');
  const [banExpiry, setBanExpiry] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{ userId: string; username: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', page, search],
    queryFn: () => adminApi.users({ page, limit: 20, search: search || undefined }).then((r) => r.data.data),
  });

  const banMutation = useMutation({
    mutationFn: ({ id, reason, expiresAt }: any) => adminApi.banUser(id, { reason, expiresAt }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      setBanModal(null);
      setBanReason('');
      setBanExpiry('');
      toast.success('User banned');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const unbanMutation = useMutation({
    mutationFn: (id: string) => adminApi.unbanUser(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'users'] }); toast.success('User unbanned'); },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteUser(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      setDeleteConfirm(null);
      toast.success('User permanently deleted');
    },
    onError: (err: any) => toast.error(err.message),
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Users</h1>
        <span className="text-slate-400 text-sm">{data?.total || 0} total</span>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input className="input-base pl-10" placeholder="Search users..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>

      <div className="card !p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <th className="text-left px-5 py-3 text-slate-400 font-medium">User</th>
              <th className="text-left px-5 py-3 text-slate-400 font-medium hidden md:table-cell">Role</th>
              <th className="text-left px-5 py-3 text-slate-400 font-medium hidden lg:table-cell">Links</th>
              <th className="text-left px-5 py-3 text-slate-400 font-medium hidden lg:table-cell">Joined</th>
              <th className="text-left px-5 py-3 text-slate-400 font-medium">Status</th>
              <th className="text-right px-5 py-3 text-slate-400 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.users?.map((user: any, i: number) => {
              const isBanned = user.bannedUser?.length > 0;
              return (
                <motion.tr key={user.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="border-t border-white/5 hover:bg-white/2 transition-colors">
                  <td className="px-5 py-3">
                    <div>
                      <p className="font-medium">{user.displayName || user.username}</p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </div>
                  </td>
                  <td className="px-5 py-3 hidden md:table-cell">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${user.role === 'ADMIN' ? 'text-amber-400' : 'text-slate-400'}`}
                      style={{ background: user.role === 'ADMIN' ? 'rgba(245,158,11,0.1)' : 'rgba(255,255,255,0.05)' }}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-5 py-3 hidden lg:table-cell text-slate-300">{user._count?.links || 0}</td>
                  <td className="px-5 py-3 hidden lg:table-cell">
                    <span className="text-slate-400 text-xs">{timeAgo(user.createdAt)}</span>
                  </td>
                  <td className="px-5 py-3">
                    {isBanned ? (
                      <span className="text-xs text-red-400 flex items-center gap-1">
                        <Ban className="w-3 h-3" /> Banned
                      </span>
                    ) : (
                      <span className="text-xs text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Active
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {isBanned ? (
                        <button onClick={() => unbanMutation.mutate(user.id)} disabled={unbanMutation.isPending}
                          className="text-xs px-3 py-1.5 rounded-lg transition-all"
                          style={{ background: 'rgba(16,185,129,0.1)', color: '#34d399', border: '1px solid rgba(16,185,129,0.2)' }}>
                          Unban
                        </button>
                      ) : (
                        <button onClick={() => setBanModal({ userId: user.id, username: user.username })}
                          className="text-xs px-3 py-1.5 rounded-lg transition-all"
                          style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
                          Ban
                        </button>
                      )}
                      {user.role !== 'ADMIN' && (
                        <button
                          onClick={() => setDeleteConfirm({ userId: user.id, username: user.username })}
                          className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-colors"
                          title="Permanently delete user"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
        {isLoading && <div className="py-12 text-center"><div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" /></div>}
        {!isLoading && !data?.users?.length && <div className="py-12 text-center text-slate-500">No users found</div>}

        {data?.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-white/5">
            <span className="text-sm text-slate-400">Page {page} of {data.pages}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40">Previous</button>
              <button onClick={() => setPage((p) => Math.min(data.pages, p + 1))} disabled={page === data.pages} className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Ban Modal */}
      {banModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="w-full max-w-md card">
            <h2 className="font-semibold mb-4">Ban @{banModal.username}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Reason (optional)</label>
                <input className="input-base" value={banReason} onChange={(e) => setBanReason(e.target.value)} placeholder="Reason for ban" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Expires (leave empty for permanent)</label>
                <input type="datetime-local" className="input-base" value={banExpiry} onChange={(e) => setBanExpiry(e.target.value)} style={{ colorScheme: 'dark' }} />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setBanModal(null)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={() => banMutation.mutate({ id: banModal.userId, reason: banReason, expiresAt: banExpiry || undefined })}
                  disabled={banMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all"
                  style={{ background: 'rgba(239,68,68,0.2)', color: '#f87171', border: '1px solid rgba(239,68,68,0.3)' }}>
                  {banMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Ban User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="w-full max-w-md card">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(239,68,68,0.15)' }}>
                <Trash2 className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h2 className="font-semibold">Permanently Delete User</h2>
                <p className="text-slate-400 text-sm">@{deleteConfirm.username}</p>
              </div>
            </div>
            <div className="p-3 rounded-xl mb-4 text-sm text-red-300"
              style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
              This will permanently delete the user and <strong>all their data</strong> (links, analytics, images, API keys). This action cannot be undone.
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="btn-secondary flex-1">Cancel</button>
              <button
                onClick={() => deleteMutation.mutate(deleteConfirm.userId)}
                disabled={deleteMutation.isPending}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all"
                style={{ background: 'rgba(239,68,68,0.25)', color: '#f87171', border: '1px solid rgba(239,68,68,0.4)' }}>
                {deleteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
