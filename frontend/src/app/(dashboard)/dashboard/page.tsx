'use client';

import { useQuery } from '@tanstack/react-query';
import { analyticsApi, linksApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { formatNumber, timeAgo, truncate } from '@/lib/utils';
import { BarChart2, Link2, MousePointer, TrendingUp, ArrowUpRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from 'recharts';

export default function DashboardPage() {
  const { user } = useAuthStore();

  const { data: analytics } = useQuery({
    queryKey: ['analytics', 'me'],
    queryFn: () => analyticsApi.me(30).then((r) => r.data.data),
  });

  const { data: linksData } = useQuery({
    queryKey: ['links'],
    queryFn: () => linksApi.list({ limit: 5 }).then((r) => r.data.data),
  });

  const stats = [
    { label: 'Total Clicks', value: analytics?.totalClicks || 0, icon: MousePointer, color: '#6366f1' },
    { label: 'This Month', value: analytics?.periodClicks || 0, icon: TrendingUp, color: '#10b981' },
    { label: 'Total Links', value: linksData?.total || 0, icon: Link2, color: '#f59e0b' },
    { label: 'Top Countries', value: analytics?.countries?.length || 0, icon: BarChart2, color: '#ec4899' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            Welcome back, {user?.displayName || user?.username}
          </h1>
          <p className="text-slate-400 text-sm mt-1">Here's what's happening with your links</p>
        </div>
        <Link href="/dashboard/links/new" className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Link
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }} className="stat-card">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">{stat.label}</span>
              <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: `${stat.color}20`, border: `1px solid ${stat.color}30` }}>
                <stat.icon className="w-4 h-4" style={{ color: stat.color }} />
              </div>
            </div>
            <p className="text-3xl font-bold mt-1">{formatNumber(stat.value)}</p>
          </motion.div>
        ))}
      </div>

      {/* Chart */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold">Clicks (last 30 days)</h2>
          <Link href="/dashboard/analytics" className="text-sm text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
            View all <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={analytics?.dailyClicks || []}>
            <defs>
              <linearGradient id="clickGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                background: 'rgba(15,23,42,0.95)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 8,
              }}
            />
            <Area type="monotone" dataKey="clicks" stroke="#6366f1" fill="url(#clickGrad)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Recent links */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Recent Links</h2>
          <Link href="/dashboard/links" className="text-sm text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
            View all <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="space-y-2">
          {linksData?.links?.slice(0, 5).map((link: any) => (
            <div key={link.id} className="flex items-center gap-3 p-3 rounded-xl glass-hover">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                <Link2 className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{link.title || truncate(link.originalUrl, 40)}</p>
                <p className="text-xs text-slate-500">{link.shortUrl}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-semibold">{formatNumber(link.totalClicks)}</p>
                <p className="text-xs text-slate-500">clicks</p>
              </div>
            </div>
          ))}
          {!linksData?.links?.length && (
            <div className="text-center py-8 text-slate-500">
              <Link2 className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No links yet. <Link href="/dashboard/links/new" className="text-indigo-400">Create your first!</Link></p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
