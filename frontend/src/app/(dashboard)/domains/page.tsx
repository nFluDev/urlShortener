'use client';

import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { domainsApi } from '@/lib/api';
import { Globe, CheckCircle, XCircle, Plus, Trash2, Loader2, Copy } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { copyToClipboard } from '@/lib/utils';

export default function DomainsPage() {
  const qc = useQueryClient();
  const [newDomain, setNewDomain] = useState('');
  const [adding, setAdding] = useState(false);

  const { data: domains, isLoading } = useQuery({
    queryKey: ['domains'],
    queryFn: () => domainsApi.list().then((r) => r.data.data),
  });

  const addMutation = useMutation({
    mutationFn: (domain: string) => domainsApi.add(domain),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['domains'] }); setNewDomain(''); setAdding(false); toast.success('Domain added'); },
    onError: (err: any) => { toast.error(err.message); setAdding(false); },
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) => domainsApi.verify(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['domains'] }); toast.success('Domain verified!'); },
    onError: (err: any) => toast.error(err.message),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => domainsApi.remove(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['domains'] }); toast.success('Domain removed'); },
    onError: (err: any) => toast.error(err.message),
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomain.trim()) return;
    setAdding(true);
    addMutation.mutate(newDomain.trim());
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold mb-1">Custom Domains</h1>
        <p className="text-slate-400 text-sm">Use your own domain for branded short links.</p>
      </div>

      {/* Add domain */}
      <div className="card">
        <h2 className="font-semibold mb-4">Add Domain</h2>
        <form onSubmit={handleAdd} className="flex gap-3">
          <input
            className="input-base flex-1"
            placeholder="links.yourdomain.com"
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
          />
          <button type="submit" disabled={adding || !newDomain.trim()} className="btn-primary flex items-center gap-2 whitespace-nowrap">
            {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Domain
          </button>
        </form>
      </div>

      {/* Domains list */}
      <div className="space-y-3">
        {isLoading && (
          <div className="text-center py-8">
            <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        )}

        {!isLoading && !domains?.length && (
          <div className="card text-center py-12">
            <Globe className="w-10 h-10 mx-auto mb-3 text-slate-600" />
            <p className="text-slate-400 mb-2">No custom domains yet</p>
            <p className="text-sm text-slate-500">Add your domain above to get started</p>
          </div>
        )}

        {domains?.map((domain: any, i: number) => (
          <motion.div key={domain.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }} className="card">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ background: domain.isVerified ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)' }}>
                  <Globe className={`w-4 h-4 ${domain.isVerified ? 'text-emerald-400' : 'text-amber-400'}`} />
                </div>
                <div>
                  <p className="font-medium">{domain.domain}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {domain.isVerified ? (
                      <span className="text-xs text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Verified
                      </span>
                    ) : (
                      <span className="text-xs text-amber-400 flex items-center gap-1">
                        <XCircle className="w-3 h-3" /> Pending verification
                      </span>
                    )}
                    {domain._count?.links > 0 && (
                      <span className="text-xs text-slate-500">{domain._count.links} links</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!domain.isVerified && (
                  <button onClick={() => verifyMutation.mutate(domain.id)}
                    disabled={verifyMutation.isPending}
                    className="btn-secondary text-xs px-3 py-1.5">
                    {verifyMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin inline" /> : 'Verify'}
                  </button>
                )}
                <button onClick={() => { if (confirm('Remove domain?')) removeMutation.mutate(domain.id); }}
                  className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!domain.isVerified && domain.verifyToken && (
              <div className="rounded-xl p-3 text-sm" style={{ background: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.2)' }}>
                <p className="text-amber-300 font-medium mb-2">DNS Verification Required</p>
                <p className="text-slate-400 text-xs mb-2">Add this TXT record to your DNS:</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs px-3 py-2 rounded-lg font-mono overflow-x-auto"
                    style={{ background: 'rgba(0,0,0,0.3)' }}>
                    nflu-verify={domain.verifyToken}
                  </code>
                  <button onClick={() => { copyToClipboard(`nflu-verify=${domain.verifyToken}`); toast.success('Copied!'); }}
                    className="p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
