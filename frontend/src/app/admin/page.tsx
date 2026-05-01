'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, usersApi } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import { Users, Link2, MousePointer, TrendingUp, Heart, Save, Loader2, Plus, X } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';

function DonateSettings() {
  const qc = useQueryClient();
  const [patreonUser, setPatreonUser] = useState('');
  const [otherLinks, setOtherLinks] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    usersApi.me().then((r) => {
      const raw = r.data.data.donateLinks;
      let links: string[] = [];
      try { links = raw ? JSON.parse(raw) : []; } catch {}
      const patreon = links.find((l: string) => l.includes('patreon.com/'));
      if (patreon) {
        const m = patreon.match(/patreon\.com\/(.+)/);
        setPatreonUser(m ? m[1] : '');
      }
      setOtherLinks(links.filter((l: string) => !l.includes('patreon.com/')));
      setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);

  const addLink = () => setOtherLinks((prev) => [...prev, '']);
  const removeLink = (i: number) => setOtherLinks((prev) => prev.filter((_, idx) => idx !== i));
  const updateLink = (i: number, val: string) =>
    setOtherLinks((prev) => prev.map((l, idx) => (idx === i ? val : l)));

  const saveMutation = useMutation({
    mutationFn: () => {
      const links: string[] = [];
      if (patreonUser.trim()) links.push(`https://patreon.com/${patreonUser.trim()}`);
      links.push(...otherLinks.map((l) => l.trim()).filter(Boolean));
      return usersApi.updateProfile({ donateLinks: links.length > 0 ? JSON.stringify(links) : null });
    },
    onSuccess: () => {
      toast.success('Donate settings saved');
      qc.invalidateQueries({ queryKey: ['public-config'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || err?.message || 'Failed to save'),
  });

  return (
    <div className="card space-y-4">
      <div className="flex items-center gap-2 mb-1">
        <Heart className="w-4 h-4" style={{ color: '#ec4899' }} />
        <h2 className="font-semibold">Donate / Support Settings</h2>
      </div>
      <p className="text-xs text-slate-500">
        A "Support" button appears globally when at least one link is set. Leave all blank to hide.
      </p>
      {!loaded ? (
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading...
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Patreon
            </label>
            <div className="flex items-stretch">
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 0.75rem',
                  fontSize: '0.8125rem',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  background: 'var(--input-bg)',
                  border: '1px solid var(--input-border)',
                  borderRight: 'none',
                  borderRadius: '0.75rem 0 0 0.75rem',
                  color: 'var(--text-muted)',
                  userSelect: 'none',
                }}
              >
                patreon.com/
              </span>
              <input
                className="input-base"
                style={{ borderRadius: '0 0.75rem 0.75rem 0' }}
                placeholder="yourpage"
                value={patreonUser}
                onChange={(e) => setPatreonUser(e.target.value)}
              />
            </div>
          </div>

          {otherLinks.map((link, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                className="input-base flex-1"
                placeholder="https://buymeacoffee.com/yourpage"
                value={link}
                onChange={(e) => updateLink(i, e.target.value)}
              />
              <button
                onClick={() => removeLink(i)}
                className="p-2 rounded-lg transition-colors"
                style={{ color: 'var(--text-secondary)' }}
                title="Remove"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}

          <button
            onClick={addLink}
            className="flex items-center gap-1.5 text-xs transition-colors hover:opacity-80"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Plus className="w-3.5 h-3.5" /> Add donate URL
          </button>

          <button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="btn-primary flex items-center gap-2"
          >
            {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save
          </button>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  const { data: analytics } = useQuery({
    queryKey: ['admin', 'analytics'],
    queryFn: () => adminApi.analytics(30).then((r) => r.data.data),
  });

  const stats = [
    { label: 'Total Users', value: analytics?.totalUsers || 0, icon: Users, color: '#6366f1' },
    { label: 'Total Links', value: analytics?.totalLinks || 0, icon: Link2, color: '#10b981' },
    { label: 'Total Clicks', value: analytics?.totalClicks || 0, icon: MousePointer, color: '#f59e0b' },
    { label: 'New Users (30d)', value: analytics?.newUsers || 0, icon: TrendingUp, color: '#ec4899' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Overview</h1>
        <div className="flex gap-3">
          <Link href="/admin/users" className="btn-secondary text-sm flex items-center gap-1">
            Users <ArrowUpRight className="w-3 h-3" />
          </Link>
          <Link href="/admin/links" className="btn-secondary text-sm flex items-center gap-1">
            Links <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="stat-card">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">{s.label}</span>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: `${s.color}20`, border: `1px solid ${s.color}30` }}>
                <s.icon className="w-4 h-4" style={{ color: s.color }} />
              </div>
            </div>
            <p className="text-3xl font-bold mt-1">{formatNumber(s.value)}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="font-semibold mb-5">Global Clicks (last 30 days)</h2>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={analytics?.dailyClicks || []}>
            <defs>
              <linearGradient id="adminGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip contentStyle={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
            <Area type="monotone" dataKey="clicks" stroke="#f59e0b" fill="url(#adminGrad)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <DonateSettings />
    </div>
  );
}
