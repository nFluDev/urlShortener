'use client';

import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { usersApi } from '@/lib/api';
import { toast } from 'sonner';
import {
  Loader2, Key, Trash2, Plus, Eye, EyeOff, Copy, Check,
  Terminal, BookOpen, Zap, Shield, ChevronRight, Code,
} from 'lucide-react';
import { copyToClipboard, timeAgo } from '@/lib/utils';
import { motion } from 'framer-motion';

const BASE_URL = typeof window !== 'undefined' ? window.location.origin : 'https://r.nflu.dev';

const endpoints = [
  {
    method: 'GET',
    path: '/api/links',
    description: 'List all your shortened links',
    params: [
      { name: 'page', type: 'number', description: 'Page number (default: 1)' },
      { name: 'limit', type: 'number', description: 'Items per page (default: 20, max: 100)' },
    ],
    example: `curl -H "X-API-Key: sk_your_key" \\
  ${BASE_URL}/api/links`,
  },
  {
    method: 'POST',
    path: '/api/links',
    description: 'Create a new shortened link',
    body: [
      { name: 'originalUrl', type: 'string', required: true, description: 'The URL to shorten' },
      { name: 'customAlias', type: 'string', required: false, description: 'Custom short code (optional)' },
      { name: 'title', type: 'string', required: false, description: 'Link title' },
      { name: 'expiresAt', type: 'string', required: false, description: 'Expiry date (ISO 8601)' },
    ],
    example: `curl -X POST \\
  -H "X-API-Key: sk_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{"originalUrl":"https://example.com"}' \\
  ${BASE_URL}/api/links`,
  },
  {
    method: 'GET',
    path: '/api/links/:id',
    description: 'Get details of a specific link',
    example: `curl -H "X-API-Key: sk_your_key" \\
  ${BASE_URL}/api/links/link-id`,
  },
  {
    method: 'DELETE',
    path: '/api/links/:id',
    description: 'Delete a link',
    example: `curl -X DELETE \\
  -H "X-API-Key: sk_your_key" \\
  ${BASE_URL}/api/links/link-id`,
  },
  {
    method: 'GET',
    path: '/api/analytics/me',
    description: 'Get your analytics overview',
    params: [
      { name: 'days', type: 'number', description: 'Time range in days (default: 30)' },
    ],
    example: `curl -H "X-API-Key: sk_your_key" \\
  "${BASE_URL}/api/analytics/me?days=7"`,
  },
];

const methodColors: Record<string, string> = {
  GET: '#10b981',
  POST: '#6366f1',
  PATCH: '#f59e0b',
  DELETE: '#ef4444',
};

export default function DeveloperSettingsPage() {
  const qc = useQueryClient();
  const [newKeyName, setNewKeyName] = useState('');
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [showCreatedKey, setShowCreatedKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedExample, setCopiedExample] = useState<string | null>(null);
  const [expandedEndpoint, setExpandedEndpoint] = useState<number | null>(0);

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
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['api-keys'] }); toast.success('Key revoked'); },
    onError: (err: any) => toast.error(err.message),
  });

  const copyExample = async (example: string, idx: number) => {
    await copyToClipboard(example);
    setCopiedExample(String(idx));
    setTimeout(() => setCopiedExample(null), 2000);
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <Terminal className="w-6 h-6 text-indigo-400" />
          Developer Settings
        </h1>
        <p className="text-slate-400 text-sm mt-1">Manage API keys and integrate with the REST API</p>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Key, label: 'Active Keys', value: apiKeys?.length ?? '—' },
          { icon: Shield, label: 'Auth Method', value: 'API Key' },
          { icon: Zap, label: 'Rate Limit', value: '100/15min' },
        ].map((stat) => (
          <div key={stat.label} className="card p-4 flex items-center gap-3">
            <stat.icon className="w-5 h-5 text-indigo-400 flex-shrink-0" />
            <div>
              <p className="text-xs text-slate-500">{stat.label}</p>
              <p className="text-sm font-semibold">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* API Keys */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Key className="w-4 h-4 text-slate-400" /> API Keys
        </h2>

        {createdKey && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="card"
            style={{ border: '1px solid rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.05)' }}>
            <p className="text-emerald-400 font-medium mb-1">API key created — save it now!</p>
            <p className="text-slate-400 text-xs mb-3">This key will not be shown again.</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs px-3 py-2 rounded-lg font-mono overflow-x-auto"
                style={{ background: 'rgba(0,0,0,0.3)' }}>
                {showCreatedKey ? createdKey : '••••••••••••••••••••••••••••••••'}
              </code>
              <button onClick={() => setShowCreatedKey(!showCreatedKey)} className="p-2 rounded-lg hover:bg-white/10 text-slate-400">
                {showCreatedKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button onClick={async () => { await copyToClipboard(createdKey); setCopiedKey(true); setTimeout(() => setCopiedKey(false), 2000); }}
                className="p-2 rounded-lg hover:bg-white/10 text-slate-400">
                {copiedKey ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <button onClick={() => setCreatedKey(null)} className="mt-3 text-xs text-slate-500 hover:text-slate-300">Dismiss</button>
          </motion.div>
        )}

        <div className="card space-y-4">
          <div className="flex gap-3">
            <input className="input-base flex-1" placeholder="Key name (e.g. Production, My App)" value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && newKeyName.trim() && createKeyMutation.mutate(newKeyName.trim())}
            />
            <button onClick={() => newKeyName.trim() && createKeyMutation.mutate(newKeyName.trim())}
              disabled={!newKeyName.trim() || createKeyMutation.isPending}
              className="btn-primary flex items-center gap-2 whitespace-nowrap">
              {createKeyMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Key
            </button>
          </div>

          <div className="space-y-2">
            {apiKeys?.map((key: any) => (
              <div key={key.id} className="flex items-center gap-3 p-3 rounded-xl"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <Key className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{key.name}</p>
                  <p className="text-xs text-slate-500 font-mono">{key.prefix}••••••••</p>
                </div>
                <div className="text-right flex-shrink-0">
                  {key.lastUsedAt
                    ? <p className="text-xs text-slate-500">Used {timeAgo(key.lastUsedAt)}</p>
                    : <p className="text-xs text-slate-600">Never used</p>
                  }
                </div>
                <button onClick={() => { if (confirm('Revoke this key?')) revokeMutation.mutate(key.id); }}
                  className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors">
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

      {/* Authentication */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Shield className="w-4 h-4 text-slate-400" /> Authentication
        </h2>
        <div className="card space-y-3 text-sm">
          <p className="text-slate-300">Pass your API key in the <code className="text-indigo-300 font-mono bg-indigo-500/10 px-1.5 py-0.5 rounded">X-API-Key</code> header with every request.</p>
          <div className="rounded-xl overflow-hidden" style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex items-center justify-between px-4 py-2 border-b border-white/5">
              <span className="text-xs text-slate-500 font-mono">Example</span>
              <button onClick={() => copyToClipboard(`curl -H "X-API-Key: sk_your_key_here" ${BASE_URL}/api/links`)}
                className="text-slate-500 hover:text-slate-300 p-1"><Copy className="w-3.5 h-3.5" /></button>
            </div>
            <pre className="px-4 py-3 text-xs text-emerald-300 font-mono overflow-x-auto">
              {`curl -H "X-API-Key: sk_your_key_here" \\
  ${BASE_URL}/api/links`}
            </pre>
          </div>
        </div>
      </div>

      {/* Endpoints */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-slate-400" /> API Reference
        </h2>
        <div className="space-y-2">
          {endpoints.map((ep, idx) => (
            <div key={idx} className="rounded-xl overflow-hidden"
              style={{ border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
              <button
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 transition-colors"
                onClick={() => setExpandedEndpoint(expandedEndpoint === idx ? null : idx)}
              >
                <span className="text-xs font-bold font-mono px-2 py-0.5 rounded"
                  style={{ color: methodColors[ep.method] || '#fff', background: `${methodColors[ep.method]}20` }}>
                  {ep.method}
                </span>
                <code className="text-sm text-slate-200 font-mono">{ep.path}</code>
                <span className="text-xs text-slate-500 flex-1">{ep.description}</span>
                <ChevronRight className={`w-4 h-4 text-slate-500 transition-transform ${expandedEndpoint === idx ? 'rotate-90' : ''}`} />
              </button>

              {expandedEndpoint === idx && (
                <div className="px-4 pb-4 space-y-3 border-t border-white/5">
                  {ep.params && ep.params.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide mb-2 mt-3">Query Parameters</p>
                      <div className="space-y-1">
                        {ep.params.map((p) => (
                          <div key={p.name} className="flex items-start gap-3 text-xs">
                            <code className="text-indigo-300 font-mono w-28 flex-shrink-0">{p.name}</code>
                            <span className="text-slate-500 w-16 flex-shrink-0">{p.type}</span>
                            <span className="text-slate-400">{p.description}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {ep.body && ep.body.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide mb-2 mt-3">Request Body</p>
                      <div className="space-y-1">
                        {ep.body.map((b) => (
                          <div key={b.name} className="flex items-start gap-3 text-xs">
                            <code className="text-indigo-300 font-mono w-28 flex-shrink-0">{b.name}</code>
                            <span className="text-slate-500 w-16 flex-shrink-0">{b.type}</span>
                            <span className={b.required ? 'text-emerald-400' : 'text-slate-500'}>
                              {b.required ? 'required' : 'optional'}
                            </span>
                            <span className="text-slate-400">{b.description}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="flex items-center justify-between mb-1 mt-3">
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Example</p>
                      <button onClick={() => copyExample(ep.example, idx)}
                        className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors">
                        {copiedExample === String(idx) ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedExample === String(idx) ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <pre className="text-xs text-slate-300 font-mono p-3 rounded-lg overflow-x-auto"
                      style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      {ep.example}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
