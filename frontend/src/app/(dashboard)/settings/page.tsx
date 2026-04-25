'use client';

import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { usersApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { toast } from 'sonner';
import { Loader2, Key, Trash2, Plus, Eye, EyeOff, Copy, Check } from 'lucide-react';
import { copyToClipboard, timeAgo } from '@/lib/utils';
import { motion } from 'framer-motion';

type ProfileForm = {
  displayName: string;
  bio: string;
  patreonUrl: string;
  donationUrl: string;
};

export default function SettingsPage() {
  const qc = useQueryClient();
  const { user, setUser } = useAuthStore();
  const [newKeyName, setNewKeyName] = useState('');
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [showCreatedKey, setShowCreatedKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'api'>('profile');

  const { register, handleSubmit, formState: { isSubmitting } } = useForm<ProfileForm>({
    defaultValues: {
      displayName: user?.displayName || '',
      bio: (user as any)?.bio || '',
      patreonUrl: (user as any)?.patreonUrl || '',
      donationUrl: (user as any)?.donationUrl || '',
    },
  });

  const { data: apiKeys } = useQuery({
    queryKey: ['api-keys'],
    queryFn: () => usersApi.getApiKeys().then((r) => r.data.data),
  });

  const updateMutation = useMutation({
    mutationFn: (data: ProfileForm) => usersApi.updateProfile(data),
    onSuccess: (res) => { setUser({ ...user!, ...res.data.data }); toast.success('Profile updated'); },
    onError: (err: any) => toast.error(err.message),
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

  const tabs = [
    { id: 'profile', label: 'Profile' },
    { id: 'api', label: 'API Keys' },
  ];

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <h1 className="text-2xl font-bold">Settings</h1>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        {tabs.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
            className="px-4 py-1.5 rounded-lg text-sm font-medium transition-all"
            style={activeTab === tab.id ? { background: 'rgba(99,102,241,0.25)', color: '#a5b4fc' } : { color: '#64748b' }}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <div className="card">
          <h2 className="font-semibold mb-5">Profile</h2>
          <form onSubmit={handleSubmit((d) => updateMutation.mutate(d))} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Display Name</label>
              <input {...register('displayName')} className="input-base" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Bio</label>
              <textarea {...register('bio')} className="input-base min-h-[100px] resize-none" placeholder="Tell something about yourself..." />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Patreon URL</label>
              <input {...register('patreonUrl')} className="input-base" placeholder="https://patreon.com/..." />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Donation URL</label>
              <input {...register('donationUrl')} className="input-base" placeholder="https://..." />
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary flex items-center gap-2">
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Save Changes
            </button>
          </form>
        </div>
      )}

      {activeTab === 'api' && (
        <div className="space-y-4">
          {createdKey && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card"
              style={{ border: '1px solid rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.05)' }}>
              <p className="text-emerald-400 font-medium mb-2">API key created — save it now!</p>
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

          <div className="card">
            <h2 className="font-semibold mb-4">API Keys</h2>
            <div className="flex gap-3 mb-5">
              <input className="input-base flex-1" placeholder="Key name (e.g. Production)" value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)} />
              <button onClick={() => newKeyName.trim() && createKeyMutation.mutate(newKeyName.trim())}
                disabled={!newKeyName.trim() || createKeyMutation.isPending}
                className="btn-primary flex items-center gap-2 whitespace-nowrap">
                {createKeyMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create Key
              </button>
            </div>

            <div className="space-y-2">
              {apiKeys?.map((key: any) => (
                <div key={key.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Key className="w-4 h-4 text-slate-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{key.name}</p>
                    <p className="text-xs text-slate-500 font-mono">{key.prefix}••••••••</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {key.lastUsedAt && <p className="text-xs text-slate-500">{timeAgo(key.lastUsedAt)}</p>}
                  </div>
                  <button onClick={() => { if (confirm('Revoke this key?')) revokeMutation.mutate(key.id); }}
                    className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {!apiKeys?.length && (
                <p className="text-slate-500 text-sm text-center py-6">No API keys yet</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
