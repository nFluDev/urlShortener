'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { analyticsApi } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import { Suspense } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie, Legend,
} from 'recharts';

const PERIOD_OPTIONS = [
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
  { label: '1y', days: 365 },
  { label: 'All', days: 0 },
];

const COLORS = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe'];

function AnalyticsContent() {
  const params = useSearchParams();
  const [days, setDays] = useState(30);

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', 'me', days],
    queryFn: () => analyticsApi.me(days).then((r) => r.data.data),
  });

  const stats = [
    { label: 'Total Clicks', value: analytics?.totalClicks || 0 },
    { label: days === 0 ? 'All Time Clicks' : `Last ${days}d`, value: analytics?.periodClicks || 0 },
    { label: 'Countries', value: analytics?.countries?.length || 0 },
    { label: 'Referrers', value: analytics?.referers?.length || 0 },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Analytics</h1>
        <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
          {PERIOD_OPTIONS.map((opt) => (
            <button key={opt.days} onClick={() => setDays(opt.days)}
              className="px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
              style={days === opt.days ? { background: 'rgba(99,102,241,0.25)', color: '#a5b4fc' } : { color: '#64748b' }}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="stat-card">
            <span className="text-sm text-slate-400">{s.label}</span>
            <span className="text-3xl font-bold mt-1">{formatNumber(s.value)}</span>
          </div>
        ))}
      </div>

      {/* Clicks Chart */}
      <div className="card">
        <h2 className="font-semibold mb-5">Clicks over time</h2>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={analytics?.dailyClicks || []}>
            <defs>
              <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip contentStyle={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
            <Area type="monotone" dataKey="clicks" stroke="#6366f1" fill="url(#grad1)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Countries */}
        <div className="card">
          <h2 className="font-semibold mb-4">Countries</h2>
          <div className="space-y-2">
            {(analytics?.countries || []).slice(0, 8).map((c: any, i: number) => {
              const max = analytics?.countries?.[0]?.count || 1;
              return (
                <div key={c.label} className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 w-5 text-right">{i + 1}</span>
                  <span className="text-sm flex-1 truncate">{c.label}</span>
                  <div className="flex items-center gap-2 flex-1">
                    <div className="flex-1 h-1.5 rounded-full bg-white/10">
                      <div className="h-full rounded-full" style={{ width: `${(c.count / max) * 100}%`, background: '#6366f1' }} />
                    </div>
                    <span className="text-xs text-slate-400 w-8 text-right">{formatNumber(c.count)}</span>
                  </div>
                </div>
              );
            })}
            {!analytics?.countries?.length && <p className="text-slate-500 text-sm text-center py-4">No data yet</p>}
          </div>
        </div>

        {/* Devices */}
        <div className="card">
          <h2 className="font-semibold mb-4">Devices</h2>
          {analytics?.devices?.length ? (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={analytics.devices.map((d: any) => ({ name: d.label, value: d.count }))}
                  cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false} fontSize={11}>
                  {analytics.devices.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-slate-500 text-sm text-center py-8">No data yet</p>}
        </div>

        {/* Browsers */}
        <div className="card">
          <h2 className="font-semibold mb-4">Browsers</h2>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={(analytics?.browsers || []).slice(0, 6)} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="label" tick={{ fontSize: 11 }} width={80} />
              <Tooltip contentStyle={{ background: 'rgba(15,23,42,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
              <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Referrers */}
        <div className="card">
          <h2 className="font-semibold mb-4">Referrers</h2>
          <div className="space-y-2">
            {(analytics?.referers || []).slice(0, 8).map((r: any, i: number) => {
              const max = analytics?.referers?.[0]?.count || 1;
              return (
                <div key={r.label} className="flex items-center gap-3">
                  <span className="text-sm flex-1 truncate">{r.label}</span>
                  <div className="flex items-center gap-2 w-32">
                    <div className="flex-1 h-1.5 rounded-full bg-white/10">
                      <div className="h-full rounded-full" style={{ width: `${(r.count / max) * 100}%`, background: '#8b5cf6' }} />
                    </div>
                    <span className="text-xs text-slate-400 w-8 text-right">{formatNumber(r.count)}</span>
                  </div>
                </div>
              );
            })}
            {!analytics?.referers?.length && <p className="text-slate-500 text-sm text-center py-4">No data yet</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  return <Suspense><AnalyticsContent /></Suspense>;
}
