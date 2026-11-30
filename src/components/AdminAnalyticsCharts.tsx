import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HeartHandshake, IndianRupee, Users } from 'lucide-react';
import { Card } from './ui/Primitives.tsx';
import { formatInr } from '../lib/utils.ts';

export interface DailyAnalyticsPoint {
  date: string;
  label: string;
  dau: number;
  newUsers: number;
  matches: number;
  revenueInr: number;
}

export interface TierDistributionItem {
  tier: string;
  count: number;
  revenueInr: number;
}

interface AdminAnalyticsChartsProps {
  series: DailyAnalyticsPoint[];
  tierDistribution: TierDistributionItem[];
}

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

const ChartTooltip: React.FC<{
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  currency?: boolean;
}> = ({ active, payload, label, currency }) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-[#381B45]/12 bg-white px-3.5 py-2.5 text-xs shadow-lg dark:border-white/15 dark:bg-[#231230]">
      <p className="font-semibold text-[#381B45] dark:text-[#FFF9F7]">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry, idx) => (
          <div key={entry.dataKey || idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[#6B5478] dark:text-[#C5B2D1]">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || '#FF647C' }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-semibold tabular-nums text-[#381B45] dark:text-[#FFF9F7]">
              {currency ? formatInr(Number(entry.value || 0)) : Number(entry.value || 0).toLocaleString('en-IN')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminAnalyticsCharts: React.FC<AdminAnalyticsChartsProps> = ({
  series,
  tierDistribution,
}) => {
  const [range, setRange] = useState<'7d' | '14d'>('14d');

  const visibleSeries = useMemo(() => {
    if (!series || series.length === 0) return [];
    return range === '7d' ? series.slice(-7) : series;
  }, [series, range]);

  const totals = useMemo(() => {
    return visibleSeries.reduce(
      (acc, point) => ({
        peakDau: Math.max(acc.peakDau, point.dau),
        newUsers: acc.newUsers + point.newUsers,
        matches: acc.matches + point.matches,
        revenueInr: acc.revenueInr + point.revenueInr,
      }),
      { peakDau: 0, newUsers: 0, matches: 0, revenueInr: 0 }
    );
  }, [visibleSeries]);

  const totalTierUsers = useMemo(
    () => tierDistribution.reduce((sum, item) => sum + item.count, 0),
    [tierDistribution]
  );

  return (
    <div className="space-y-6">
      {/* Header + Timeframe Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
            Platform Growth &amp; Monetization Trends
          </h2>
          <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
            Live UTC daily aggregates from PostgreSQL · Zero PII or private chat content exposed
          </p>
        </div>
        <div className="inline-flex rounded-xl bg-[#381B45]/8 p-1 dark:bg-white/10" role="group" aria-label="Chart date range">
          {(['7d', '14d'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setRange(option)}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-medium uppercase cursor-pointer transition-colors ${
                range === option
                  ? 'bg-white text-[#381B45] shadow-sm dark:bg-[#381B45] dark:text-white'
                  : 'text-[#6B5478] dark:text-[#C5B2D1]'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {/* Primary Chart: Daily Active Users & New Registrations */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF647C]/12 text-[#FF647C]">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                Daily Active Users &amp; Registrations
              </h3>
              <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
                Unique active accounts and daily onboarding intake
              </p>
            </div>
          </div>
          <div className="flex items-center gap-5 text-right">
            <div>
              <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">Peak DAU</p>
              <p className="font-display text-lg font-bold tabular-nums text-[#381B45] dark:text-[#FFF9F7]">
                {totals.peakDau}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">New Signups</p>
              <p className="font-display text-lg font-bold tabular-nums text-[#E9B96E]">
                +{totals.newUsers}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={visibleSeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="anbuDauGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF647C" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#FF647C" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="anbuNewUsersGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#E9B96E" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#E9B96E" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(126, 103, 138, 0.18)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#7E678A' }}
                axisLine={false}
                tickLine={false}
                minTickGap={16}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#7E678A' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="dau"
                name="Daily Active Users"
                stroke="#FF647C"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#anbuDauGradient)"
                activeDot={{ r: 5, fill: '#FF647C', stroke: '#FFF9F7', strokeWidth: 2 }}
              />
              <Area
                type="monotone"
                dataKey="newUsers"
                name="New Registrations"
                stroke="#E9B96E"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#anbuNewUsersGradient)"
                activeDot={{ r: 4, fill: '#E9B96E', stroke: '#381B45', strokeWidth: 1.5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF647C]" />
            Daily Active Users
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E9B96E]" />
            New Registrations
          </span>
        </div>
      </Card>

      {/* Secondary Row: Subscription Revenue (INR) + Match Creation Metrics */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Subscription Revenue Card */}
        <Card className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9B96E]/20 text-[#9A6E22] dark:text-[#E9B96E]">
                  <IndianRupee className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                    Subscription Revenue (INR)
                  </h3>
                  <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
                    Verified Razorpay &amp; preview transactions
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">Period Total</p>
                <p className="font-display text-lg font-bold tabular-nums text-[#381B45] dark:text-[#E9B96E]">
                  {formatInr(totals.revenueInr)}
                </p>
              </div>
            </div>

            <div className="mt-5 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={visibleSeries} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(126, 103, 138, 0.18)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#7E678A' }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={18}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#7E678A' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip content={<ChartTooltip currency />} />
                  <Bar
                    dataKey="revenueInr"
                    name="Revenue"
                    fill="#E9B96E"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Subscription Tier Breakdown */}
          {tierDistribution.length > 0 && (
            <div className="mt-5 border-t border-[#381B45]/10 pt-4 dark:border-white/10">
              <p className="text-[11px] font-medium text-[#6B5478] dark:text-[#B59EC2]">
                Active Membership Distribution
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {tierDistribution.map((item) => {
                  const pct = totalTierUsers > 0 ? Math.round((item.count / totalTierUsers) * 100) : 0;
                  return (
                    <div
                      key={item.tier}
                      className="rounded-xl border border-[#381B45]/10 bg-[#FFF9F7] px-3 py-2 dark:border-white/10 dark:bg-[#14091B]"
                    >
                      <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">{item.tier}</p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-[#381B45] dark:text-[#FFF9F7]">
                        {item.count}{' '}
                        <span className="text-[11px] font-normal text-[#7E678A]">({pct}%)</span>
                      </p>
                      <p className="text-[10px] tabular-nums text-[#7E678A] dark:text-[#B59EC2]">
                        {formatInr(item.revenueInr)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* Match Creation Metrics Card */}
        <Card className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#381B45]/10 text-[#381B45] dark:bg-white/10 dark:text-[#FF647C]">
                  <HeartHandshake className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                    Match Creation Metrics
                  </h3>
                  <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
                    Daily mutual-consent connections via AnbuMatch AI™
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">Period Matches</p>
                <p className="font-display text-lg font-bold tabular-nums text-[#FF647C]">
                  {totals.matches}
                </p>
              </div>
            </div>

            <div className="mt-5 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={visibleSeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(126, 103, 138, 0.18)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#7E678A' }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={18}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#7E678A' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar
                    dataKey="matches"
                    name="Matches Created"
                    fill="#FF647C"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#381B45]/10 pt-4 text-xs dark:border-white/10">
            <span className="text-[#6B5478] dark:text-[#B59EC2]">
              Daily average ({range === '7d' ? '7 days' : '14 days'})
            </span>
            <span className="font-semibold tabular-nums text-[#381B45] dark:text-[#FFF9F7]">
              {visibleSeries.length > 0 ? (totals.matches / visibleSeries.length).toFixed(1) : '0.0'} matches / day
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
};
