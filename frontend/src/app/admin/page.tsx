'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, usersApi } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import { Users, Link2, MousePointer, TrendingUp, Heart, Save, Loader2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';

function DonateSettings() {
  const qc = useQueryClient();
  const [patreonUrl, setPatreonUrl] = useState('');
  const [donationUrl, setDonationUrl] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // Load from current admin's own profile, not from public config
    usersApi.me().then((r) => {
      setPatreonUrl(r.data.data.patreonUrl || '');
      setDonationUrl(r.data.data.donationUrl || '');
      setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);

  const saveMutation = useMutation({
    mutationFn: () => usersApi.updateProfile({
      patreonUrl: patreonUrl.trim() || null,
      donationUrl: donationUrl.trim() || null,
    }),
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
        If set, a "Support" button will appear globally for all visitors. Leave blank to hide.
      </p>
      {!loaded ? (
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading...
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Patreon URL
            </label>
            <input
              className="input-base"
              placeholder="https://patreon.com/yourpage"
              value={patreonUrl}
              onChange={(e) => setPatreonUrl(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Donation URL (fallback if no Patreon)
            </label>
            <input
              className="input-base"
              placeholder="https://buymeacoffee.com/yourpage"
              value={donationUrl}
              onChange={(e) => setDonationUrl(e.target.value)}
            />
          </div>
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
