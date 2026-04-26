'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
import {
  Shield,
  Ban,
  CheckCircle,
  Search,
  Loader2,
  Trash2,
  Eye,
  Link2,
  MousePointer,
  Image as ImageIcon,
  Key,
  Mail,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

function formatNumber(n: number) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return String(n);
}

function formatDate(d: string | null) {
  if (!d) return 'Never';
  return new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

function StatsModal({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'user-stats', userId],
    queryFn: () => adminApi.getUserStats(userId).then((r) => r.data.data),
  });

  const stats = data
    ? [
        { label: 'Total Links', value: data.totalLinks, icon: Link2, color: '#6366f1' },
        { label: 'Active Links', value: data.activeLinks, icon: Link2, color: '#10b981' },
        { label: 'Total Clicks', value: data.totalClicks, icon: MousePointer, color: '#f59e0b' },
        { label: 'Images', value: data._count?.images ?? 0, icon: ImageIcon, color: '#ec4899' },
        { label: 'API Keys', value: data._count?.apiKeys ?? 0, icon: Key, color: '#8b5cf6' },
      ]
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'var(--overlay-bg)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <motion.div
        className="w-full max-w-lg card !p-0 overflow-hidden"
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.18 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid var(--glass-border)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
            >
              {isLoading ? '…' : (data?.displayName || data?.username || '?')[0].toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                {isLoading ? '...' : data?.displayName || data?.username}
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isLoading ? '' : data?.email}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/5 transition-colors"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="py-12 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} />
          </div>
        ) : (
          <div className="p-6 space-y-5">
            {/* Stats grid */}
            <div className="grid grid-cols-3 gap-3">
              {stats.map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl p-3 flex flex-col gap-1"
                  style={{ background: `${s.color}10`, border: `1px solid ${s.color}20` }}
                >
                  <div className="flex items-center gap-1.5">
                    <s.icon className="w-3.5 h-3.5" style={{ color: s.color }} />
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {s.label}
                    </span>
                  </div>
                  <p className="text-xl font-bold" style={{ color: s.color }}>
                    {formatNumber(s.value)}
                  </p>
                </div>
              ))}
            </div>

            {/* Account info */}
            <div className="space-y-2" style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '1rem' }}>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Account
              </p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Role</span>
                  <span
                    className="font-medium"
                    style={{ color: data?.role === 'ADMIN' ? '#f59e0b' : 'var(--text-primary)' }}
                  >
                    {data?.role}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Status</span>
                  <span
                    className="font-medium flex items-center gap-1"
                    style={{ color: data?.isActive ? '#10b981' : '#ef4444' }}
                  >
                    {data?.isActive ? (
                      <><CheckCircle className="w-3 h-3" /> Active</>
                    ) : (
                      <><Ban className="w-3 h-3" /> Inactive</>
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Email verified</span>
                  <span
                    className="font-medium flex items-center gap-1"
                    style={{ color: data?.isEmailVerified ? '#10b981' : '#f59e0b' }}
                  >
                    <Mail className="w-3 h-3" />
                    {data?.isEmailVerified ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>OAuth</span>
                  <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                    {[data?.googleId && 'Google', data?.githubId && 'GitHub']
                      .filter(Boolean)
                      .join(', ') || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Joined</span>
                  <span style={{ color: 'var(--text-primary)' }}>{formatDate(data?.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-muted)' }}>Last login</span>
                  <span style={{ color: 'var(--text-primary)' }}>{formatDate(data?.lastLoginAt)}</span>
                </div>
              </div>
            </div>

            {/* Active bans */}
            {data?.bannedUser?.length > 0 && (
              <div
                className="rounded-xl p-3 text-sm"
                style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}
              >
                <p className="font-medium text-red-400 mb-1 flex items-center gap-1">
                  <Ban className="w-3.5 h-3.5" /> Active Ban
                </p>
                <p style={{ color: 'var(--text-secondary)' }}>
                  {data.bannedUser[0]?.reason || 'No reason given'}
                </p>
                {data.bannedUser[0]?.expiresAt && (
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    Expires: {formatDate(data.bannedUser[0].expiresAt)}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [banModal, setBanModal] = useState<{ userId: string; username: string } | null>(null);
  const [banReason, setBanReason] = useState('');
  const [banExpiry, setBanExpiry] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{ userId: string; username: string } | null>(null);
  const [statsUserId, setStatsUserId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', page, search],
    queryFn: () =>
      adminApi.users({ page, limit: 20, search: search || undefined }).then((r) => r.data.data),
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      toast.success('User unbanned');
    },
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
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Users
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
          placeholder="Search users..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <div className="card !p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
              {['User', 'Role', 'Links', 'Joined', 'Status', 'Actions'].map((h, i) => (
                <th
                  key={h}
                  className={`text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider ${i >= 2 && i <= 3 ? 'hidden lg:table-cell' : i === 1 ? 'hidden md:table-cell' : ''}`}
                  style={{ color: 'var(--text-muted)' }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.users?.map((user: any, i: number) => {
              const isBanned = user.bannedUser?.length > 0;
              return (
                <motion.tr
                  key={user.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="transition-colors"
                  style={{ borderTop: '1px solid var(--glass-border)' }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = 'var(--table-hover)')
                  }
                  onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                >
                  <td className="px-5 py-3">
                    <div>
                      <p className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
                        {user.displayName || user.username}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {user.email}
                      </p>
                    </div>
                  </td>
                  <td className="px-5 py-3 hidden md:table-cell">
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{
                        background:
                          user.role === 'ADMIN' ? 'rgba(245,158,11,0.12)' : 'var(--glass-bg)',
                        color: user.role === 'ADMIN' ? '#f59e0b' : 'var(--text-secondary)',
                        border: `1px solid ${user.role === 'ADMIN' ? 'rgba(245,158,11,0.2)' : 'var(--glass-border)'}`,
                      }}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-5 py-3 hidden lg:table-cell" style={{ color: 'var(--text-primary)' }}>
                    {user._count?.links || 0}
                  </td>
                  <td className="px-5 py-3 hidden lg:table-cell">
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {timeAgo(user.createdAt)}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    {isBanned ? (
                      <span
                        className="text-xs flex items-center gap-1"
                        style={{ color: '#f87171' }}
                      >
                        <Ban className="w-3 h-3" /> Banned
                      </span>
                    ) : (
                      <span
                        className="text-xs flex items-center gap-1"
                        style={{ color: '#34d399' }}
                      >
                        <CheckCircle className="w-3 h-3" /> Active
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Stats button */}
                      <button
                        onClick={() => setStatsUserId(user.id)}
                        className="p-1.5 rounded-lg transition-colors"
                        style={{ color: 'var(--text-muted)' }}
                        onMouseEnter={(e) => {
                          (e.currentTarget as HTMLButtonElement).style.background =
                            'rgba(99,102,241,0.12)';
                          (e.currentTarget as HTMLButtonElement).style.color = '#818cf8';
                        }}
                        onMouseLeave={(e) => {
                          (e.currentTarget as HTMLButtonElement).style.background = '';
                          (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)';
                        }}
                        title="View stats"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      {/* Ban / Unban */}
                      {isBanned ? (
                        <button
                          onClick={() => unbanMutation.mutate(user.id)}
                          disabled={unbanMutation.isPending}
                          className="text-xs px-2.5 py-1.5 rounded-lg transition-all"
                          style={{
                            background: 'rgba(16,185,129,0.08)',
                            color: '#34d399',
                            border: '1px solid rgba(16,185,129,0.18)',
                          }}
                        >
                          Unban
                        </button>
                      ) : (
                        <button
                          onClick={() => setBanModal({ userId: user.id, username: user.username })}
                          className="text-xs px-2.5 py-1.5 rounded-lg transition-all"
                          style={{
                            background: 'rgba(239,68,68,0.08)',
                            color: '#f87171',
                            border: '1px solid rgba(239,68,68,0.18)',
                          }}
                        >
                          Ban
                        </button>
                      )}

                      {/* Delete */}
                      {user.role !== 'ADMIN' && (
                        <button
                          onClick={() =>
                            setDeleteConfirm({ userId: user.id, username: user.username })
                          }
                          className="p-1.5 rounded-lg transition-colors"
                          style={{ color: 'var(--text-muted)' }}
                          onMouseEnter={(e) => {
                            (e.currentTarget as HTMLButtonElement).style.background =
                              'rgba(239,68,68,0.12)';
                            (e.currentTarget as HTMLButtonElement).style.color = '#f87171';
                          }}
                          onMouseLeave={(e) => {
                            (e.currentTarget as HTMLButtonElement).style.background = '';
                            (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)';
                          }}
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

        {isLoading && (
          <div className="py-12 text-center">
            <Loader2
              className="w-6 h-6 animate-spin mx-auto"
              style={{ color: 'var(--accent)' }}
            />
          </div>
        )}
        {!isLoading && !data?.users?.length && (
          <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            No users found
          </div>
        )}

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

      {/* Stats Modal */}
      <AnimatePresence>
        {statsUserId && (
          <StatsModal userId={statsUserId} onClose={() => setStatsUserId(null)} />
        )}
      </AnimatePresence>

      {/* Ban Modal */}
      {banModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'var(--overlay-bg)', backdropFilter: 'blur(4px)' }}
        >
          <div className="w-full max-w-md card">
            <h2 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
              Ban @{banModal.username}
            </h2>
            <div className="space-y-4">
              <div>
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Reason (optional)
                </label>
                <input
                  className="input-base"
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Reason for ban"
                />
              </div>
              <div>
                <label
                  className="block text-sm font-medium mb-1.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Expires (leave empty for permanent)
                </label>
                <input
                  type="datetime-local"
                  className="input-base"
                  value={banExpiry}
                  onChange={(e) => setBanExpiry(e.target.value)}
                />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setBanModal(null)} className="btn-secondary flex-1">
                  Cancel
                </button>
                <button
                  onClick={() =>
                    banMutation.mutate({
                      id: banModal.userId,
                      reason: banReason,
                      expiresAt: banExpiry || undefined,
                    })
                  }
                  disabled={banMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all"
                  style={{
                    background: 'rgba(239,68,68,0.15)',
                    color: '#f87171',
                    border: '1px solid rgba(239,68,68,0.25)',
                  }}
                >
                  {banMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Ban
                  User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'var(--overlay-bg)', backdropFilter: 'blur(4px)' }}
        >
          <div className="w-full max-w-md card">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'rgba(239,68,68,0.12)' }}
              >
                <Trash2 className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h2 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Permanently Delete User
                </h2>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  @{deleteConfirm.username}
                </p>
              </div>
            </div>
            <div
              className="p-3 rounded-xl mb-4 text-sm"
              style={{
                background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.2)',
                color: '#f87171',
              }}
            >
              This will permanently delete the user and{' '}
              <strong>all their data</strong> (links, analytics, images, API keys). This action
              cannot be undone.
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteConfirm.userId)}
                disabled={deleteMutation.isPending}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all"
                style={{
                  background: 'rgba(239,68,68,0.2)',
                  color: '#f87171',
                  border: '1px solid rgba(239,68,68,0.35)',
                }}
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
