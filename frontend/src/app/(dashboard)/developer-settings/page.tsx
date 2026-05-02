'use client';

import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { usersApi } from '@/lib/api';
import { toast } from 'sonner';
import {
  Loader2, Key, Trash2, Plus, Eye, EyeOff, Copy, Check,
  Terminal, Zap, Shield, BookOpen, BarChart2, TrendingUp, Clock,
  ArrowUpRight,
} from 'lucide-react';
import { copyToClipboard, timeAgo } from '@/lib/utils';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function DeveloperSettingsPage() {
  const qc = useQueryClient();
  const [newKeyName, setNewKeyName] = useState('');
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [showCreatedKey, setShowCreatedKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  const { data: apiKeys } = useQuery({
    queryKey: ['api-keys'],
    queryFn: () => usersApi.getApiKeys().then((r) => r.data.data),
  });

  const createKeyMutation = useMutation({
    mutationFn: (name: string) => usersApi.createApiKey(name),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['api-keys'] });
      setCreatedKey(res.data.data.key);
      setNewKeyName('');
      toast.success('API key created');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => usersApi.revokeApiKey(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['api-keys'] });
      toast.success('Key revoked');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const totalCalls = apiKeys?.reduce((sum: number, k: any) => sum + (k.usageCount ?? 0), 0) ?? 0;
  const mostUsed = apiKeys?.reduce((best: any, k: any) => (!best || (k.usageCount ?? 0) > (best.usageCount ?? 0) ? k : best), null);

  return (
    <div className="space-y-8 animate-fade-in max-w-3xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <Terminal className="w-6 h-6 text-indigo-400" />
            API Keys
          </h1>
          <p className="text-slate-400 text-sm mt-1">Manage your API keys and view usage analytics</p>
        </div>
        <Link
          href="/developer-settings/api-docs"
          className="btn-secondary flex items-center gap-2 text-sm"
        >
          <BookOpen className="w-4 h-4" /> API Documentation <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: Key, label: 'Active Keys', value: apiKeys?.length ?? '—', color: '#6366f1' },
          { icon: BarChart2, label: 'Total Calls', value: totalCalls.toLocaleString(), color: '#10b981' },
          { icon: Shield, label: 'Auth Method', value: 'API Key', color: '#f59e0b' },
          { icon: Zap, label: 'Rate Limit', value: '100/15min', color: '#ec4899' },
        ].map((stat) => (
          <div key={stat.label} className="card p-4 flex items-center gap-3">
            <stat.icon className="w-5 h-5 flex-shrink-0" style={{ color: stat.color }} />
            <div className="min-w-0">
              <p className="text-xs text-slate-500">{stat.label}</p>
              <p className="text-sm font-semibold truncate">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Create new key + new key banner */}
      {createdKey && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="card"
          style={{ border: '1px solid rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.05)' }}
        >
          <p className="text-emerald-400 font-medium mb-1">API key created — save it now!</p>
          <p className="text-slate-400 text-xs mb-3">This key will not be shown again.</p>
          <div className="flex items-center gap-2">
            <code
              className="flex-1 text-xs px-3 py-2 rounded-lg font-mono overflow-x-auto"
              style={{ background: 'rgba(0,0,0,0.3)' }}
            >
              {showCreatedKey ? createdKey : '••••••••••••••••••••••••••••••••'}
            </code>
            <button
              onClick={() => setShowCreatedKey(!showCreatedKey)}
              className="p-2 rounded-lg hover:bg-white/10 text-slate-400"
            >
              {showCreatedKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
            <button
              onClick={async () => {
                await copyToClipboard(createdKey);
                setCopiedKey(true);
                setTimeout(() => setCopiedKey(false), 2000);
              }}
              className="p-2 rounded-lg hover:bg-white/10 text-slate-400"
            >
              {copiedKey ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <button onClick={() => setCreatedKey(null)} className="mt-3 text-xs text-slate-500 hover:text-slate-300">
            Dismiss
          </button>
        </motion.div>
      )}

      {/* Keys list */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Key className="w-4 h-4 text-slate-400" /> Your API Keys
        </h2>

        <div className="card space-y-4">
          <div className="flex gap-3">
            <input
              className="input-base flex-1"
              placeholder="Key name (e.g. Production, My App)"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && newKeyName.trim() && createKeyMutation.mutate(newKeyName.trim())}
            />
            <button
              onClick={() => newKeyName.trim() && createKeyMutation.mutate(newKeyName.trim())}
              disabled={!newKeyName.trim() || createKeyMutation.isPending}
              className="btn-primary flex items-center gap-2 whitespace-nowrap"
            >
              {createKeyMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create
            </button>
          </div>

          <div className="space-y-2">
            {apiKeys?.map((key: any) => (
              <div
                key={key.id}
                className="flex items-center gap-3 p-3 rounded-xl"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <Key className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{key.name}</p>
                  <p className="text-xs text-slate-500 font-mono">{key.prefix}••••••••</p>
                </div>

                {/* Usage stats */}
                <div className="hidden sm:flex flex-col items-end gap-0.5 flex-shrink-0">
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <TrendingUp className="w-3 h-3" />
                    <span>{(key.usageCount ?? 0).toLocaleString()} calls</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-slate-600">
                    <Clock className="w-3 h-3" />
                    <span>
                      {key.lastUsedAt ? `Used ${timeAgo(key.lastUsedAt)}` : 'Never used'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => { if (confirm('Revoke this key?')) revokeMutation.mutate(key.id); }}
                  className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors flex-shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {!apiKeys?.length && (
              <div className="text-center py-8">
                <Key className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-slate-500 text-sm">No API keys yet</p>
                <p className="text-slate-600 text-xs mt-1">Create a key to start using the API</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Most active key */}
      {mostUsed && (mostUsed.usageCount ?? 0) > 0 && (
        <div className="card" style={{ border: '1px solid rgba(99,102,241,0.2)', background: 'rgba(99,102,241,0.04)' }}>
          <p className="text-xs text-slate-500 uppercase tracking-wide mb-2">Most Active Key</p>
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'rgba(99,102,241,0.15)' }}
            >
              <TrendingUp className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <p className="text-sm font-semibold">{mostUsed.name}</p>
              <p className="text-xs text-slate-500">
                {(mostUsed.usageCount ?? 0).toLocaleString()} total calls
                {mostUsed.lastUsedAt && ` · Last used ${timeAgo(mostUsed.lastUsedAt)}`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Auth quick-ref */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Shield className="w-4 h-4 text-slate-400" /> Authentication
        </h2>
        <div className="card space-y-3 text-sm">
          <p className="text-slate-300">
            Pass your API key in the{' '}
            <code className="text-indigo-300 font-mono bg-indigo-500/10 px-1.5 py-0.5 rounded">X-API-Key</code>{' '}
            header with every request.
          </p>
          <div
            className="rounded-xl overflow-hidden"
            style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <pre className="px-4 py-3 text-xs text-emerald-300 font-mono overflow-x-auto">
              {`curl -H "X-API-Key: sk_your_key" \\
  https://r.nflu.dev/api/links`}
            </pre>
          </div>
          <Link href="/developer-settings/api-docs" className="text-indigo-400 text-xs hover:text-indigo-300 flex items-center gap-1">
            View full API documentation <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
