'use client';

import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import { Users, Link2, MousePointer, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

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
        {stats.map((s, i) => (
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
    </div>
  );
}
