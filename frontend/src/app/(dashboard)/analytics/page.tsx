'use client';

import { useState, useEffect, Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { analyticsApi } from '@/lib/api';
import { formatNumber } from '@/lib/utils';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie,
} from 'recharts';
import { feature } from 'topojson-client';

const PERIOD_OPTIONS = [
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
  { label: '1y', days: 365 },
  { label: 'All', days: 0 },
];

const COLORS = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe'];

// Country ISO alpha-2 → ISO 3166-1 numeric (for world map)
const ALPHA2_TO_NUM: Record<string, number> = {
  US: 840, TR: 792, DE: 276, GB: 826, FR: 250, JP: 392, CN: 156, RU: 643,
  IN: 356, BR: 76, CA: 124, AU: 36, KR: 410, NL: 528, ES: 724, IT: 380,
  PL: 616, SE: 752, CH: 756, NO: 578, DK: 208, FI: 246, AT: 40, BE: 56,
  PT: 620, CZ: 203, HU: 348, RO: 642, GR: 300, IL: 376, AR: 32, MX: 484,
  ZA: 710, NG: 566, EG: 818, ID: 360, TH: 764, VN: 704, PH: 608, MY: 458,
  PK: 586, BD: 50, UA: 804, SA: 682, AE: 784, IR: 364, IQ: 368, SG: 702,
  HK: 344, TW: 158, NZ: 554, CO: 170, CL: 152, PE: 604, VE: 862, EC: 218,
  BY: 112, KZ: 398, UZ: 860, AZ: 31, GE: 268, AM: 51,
  SK: 703, HR: 191, SI: 705, RS: 688, BG: 100, LT: 440, LV: 428, EE: 233,
  MA: 504, TN: 788, DZ: 12, LY: 434, GH: 288, KE: 404, ET: 231, TZ: 834,
};

function WorldMap({ countries }: { countries: { label: string; count: number }[] }) {
  const [geoData, setGeoData] = useState<any>(null);
  const [hovered, setHovered] = useState<{ name: string; count: number } | null>(null);

  const countryMap = new Map(countries.map((c) => [c.label, c.count]));
  const maxCount = countries[0]?.count || 1;

  useEffect(() => {
    // Load topology from CDN
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json')
      .then((r) => r.json())
      .then((topology) => {
        setGeoData(feature(topology, topology.objects.countries));
      })
      .catch(() => {});
  }, []);

  const getCountryAlpha2 = (numericId: number): string | null => {
    const entry = Object.entries(ALPHA2_TO_NUM).find(([, v]) => v === numericId);
    return entry ? entry[0] : null;
  };

  const getColor = (alpha2: string | null): string => {
    if (!alpha2) return 'var(--glass-border)';
    const count = countryMap.get(alpha2);
    if (!count) return 'var(--glass-border)';
    const intensity = Math.pow(count / maxCount, 0.5);
    const r = Math.round(99 + intensity * (168 - 99));
    const g = Math.round(102 + intensity * (85 - 102));
    const b = Math.round(241 + intensity * (247 - 241));
    return `rgb(${r},${g},${b})`;
  };

  if (!geoData) {
    return (
      <div className="w-full h-48 flex items-center justify-center" style={{ color: 'var(--text-muted)' }}>
        <div className="text-sm">Loading map...</div>
      </div>
    );
  }

  const width = 800;
  const height = 400;
  const scale = 130;
  const cx = width / 2;
  const cy = height / 2 + 30;

  // Simple equirectangular projection
  const project = ([lon, lat]: [number, number]): [number, number] => {
    const x = cx + (lon / 180) * (width / 2) * (scale / 130);
    const y = cy - (lat / 90) * (height / 2) * (scale / 130);
    return [x, y];
  };

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ maxHeight: 300 }}>
        <rect width={width} height={height} fill="transparent" />
        {geoData.features.map((geo: any) => {
          const numId = parseInt(geo.id);
          const alpha2 = getCountryAlpha2(numId);
          const count = alpha2 ? countryMap.get(alpha2) || 0 : 0;
          const color = getColor(alpha2);

          const pathParts: string[] = [];
          const geom = geo.geometry;

          const renderRing = (ring: [number, number][]) => {
            const pts = ring.map(project);
            return `M ${pts.map((p) => p.join(',')).join(' L ')} Z`;
          };

          if (geom.type === 'Polygon') {
            geom.coordinates.forEach((ring: [number, number][]) => {
              pathParts.push(renderRing(ring));
            });
          } else if (geom.type === 'MultiPolygon') {
            geom.coordinates.forEach((polygon: [number, number][][]) => {
              polygon.forEach((ring) => pathParts.push(renderRing(ring)));
            });
          }

          return (
            <path
              key={geo.id}
              d={pathParts.join(' ')}
              fill={color}
              stroke="var(--bg-primary)"
              strokeWidth={0.5}
              style={{ cursor: count > 0 ? 'pointer' : 'default', transition: 'fill 0.2s' }}
              onMouseEnter={() => {
                if (alpha2 && count > 0) {
                  const countryName = geo.properties?.name || alpha2;
                  setHovered({ name: countryName, count });
                }
              }}
              onMouseLeave={() => setHovered(null)}
            />
          );
        })}
      </svg>
      {hovered && (
        <div
          className="absolute bottom-4 left-4 px-3 py-2 rounded-xl text-sm pointer-events-none"
          style={{ background: 'var(--tooltip-bg)', border: '1px solid var(--glass-border)', color: 'var(--text-primary)' }}
        >
          <span className="font-medium">{hovered.name}</span>
          <span className="ml-2" style={{ color: 'var(--accent)' }}>
            {formatNumber(hovered.count)} clicks
          </span>
        </div>
      )}
    </div>
  );
}

function AnalyticsContent() {
  const params = useSearchParams();
  const linkId = params.get('linkId');
  const [days, setDays] = useState(30);

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', linkId || 'me', days],
    queryFn: () =>
      linkId
        ? analyticsApi.link(linkId, days).then((r) => r.data.data)
        : analyticsApi.me(days).then((r) => r.data.data),
  });

  const stats = [
    { label: 'Total Clicks', value: analytics?.totalClicks || 0 },
    { label: days === 0 ? 'All Time' : `Last ${days}d`, value: analytics?.periodClicks || 0 },
    { label: 'Countries', value: analytics?.countries?.length || 0 },
    { label: 'Referrers', value: analytics?.referers?.length || 0 },
  ];

  const tooltipStyle = {
    background: 'var(--tooltip-bg)',
    border: '1px solid var(--glass-border)',
    borderRadius: 8,
    color: 'var(--text-primary)',
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Analytics
          </h1>
          {linkId && (
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Showing data for specific link
            </p>
          )}
        </div>
        <div
          className="flex gap-1 p-1 rounded-xl"
          style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}
        >
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.days}
              onClick={() => setDays(opt.days)}
              className="px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
              style={
                days === opt.days
                  ? { background: 'rgba(99,102,241,0.25)', color: '#a5b4fc' }
                  : { color: 'var(--text-muted)' }
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="stat-card">
            <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {s.label}
            </span>
            <span className="text-3xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
              {formatNumber(s.value)}
            </span>
          </div>
        ))}
      </div>

      {/* Clicks Chart */}
      <div className="card">
        <h2 className="font-semibold mb-5" style={{ color: 'var(--text-primary)' }}>
          Clicks over time
        </h2>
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
            <Tooltip contentStyle={tooltipStyle} />
            <Area type="monotone" dataKey="clicks" stroke="#6366f1" fill="url(#grad1)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* World Map */}
      {analytics?.countries?.length > 0 && (
        <div className="card">
          <h2 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Clicks by Country
          </h2>
          <WorldMap countries={analytics.countries} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Countries list */}
        <div className="card">
          <h2 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Top Countries
          </h2>
          <div className="space-y-2">
            {(analytics?.countries || []).slice(0, 8).map((c: any, i: number) => {
              const max = analytics?.countries?.[0]?.count || 1;
              return (
                <div key={c.label} className="flex items-center gap-3">
                  <span className="text-xs w-5 text-right" style={{ color: 'var(--text-muted)' }}>
                    {i + 1}
                  </span>
                  <span className="text-sm flex-1 truncate" style={{ color: 'var(--text-primary)' }}>
                    {c.label}
                  </span>
                  <div className="flex items-center gap-2 flex-1">
                    <div className="flex-1 h-1.5 rounded-full" style={{ background: 'var(--glass-border)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${(c.count / max) * 100}%`, background: '#6366f1' }}
                      />
                    </div>
                    <span className="text-xs w-8 text-right" style={{ color: 'var(--text-muted)' }}>
                      {formatNumber(c.count)}
                    </span>
                  </div>
                </div>
              );
            })}
            {!analytics?.countries?.length && (
              <p className="text-sm text-center py-4" style={{ color: 'var(--text-muted)' }}>
                No data yet
              </p>
            )}
          </div>
        </div>

        {/* Devices */}
        <div className="card">
          <h2 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Devices
          </h2>
          {analytics?.devices?.length ? (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={analytics.devices.map((d: any) => ({ name: d.label, value: d.count }))}
                  cx="50%" cy="50%" outerRadius={70} dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false} fontSize={11}
                >
                  {analytics.devices.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-center py-8" style={{ color: 'var(--text-muted)' }}>
              No data yet
            </p>
          )}
        </div>

        {/* Browsers */}
        <div className="card">
          <h2 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Browsers
          </h2>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={(analytics?.browsers || []).slice(0, 6)} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="label" tick={{ fontSize: 11 }} width={80} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Referrers */}
        <div className="card">
          <h2 className="font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Referrers
          </h2>
          <div className="space-y-2">
            {(analytics?.referers || []).slice(0, 8).map((r: any) => {
              const max = analytics?.referers?.[0]?.count || 1;
              return (
                <div key={r.label} className="flex items-center gap-3">
                  <span className="text-sm flex-1 truncate" style={{ color: 'var(--text-primary)' }}>
                    {r.label}
                  </span>
                  <div className="flex items-center gap-2 w-32">
                    <div className="flex-1 h-1.5 rounded-full" style={{ background: 'var(--glass-border)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${(r.count / max) * 100}%`, background: '#8b5cf6' }}
                      />
                    </div>
                    <span className="text-xs w-8 text-right" style={{ color: 'var(--text-muted)' }}>
                      {formatNumber(r.count)}
                    </span>
                  </div>
                </div>
              );
            })}
            {!analytics?.referers?.length && (
              <p className="text-sm text-center py-4" style={{ color: 'var(--text-muted)' }}>
                No data yet
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense>
      <AnalyticsContent />
    </Suspense>
  );
}
