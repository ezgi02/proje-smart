'use client'

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'

type KPIProps = {
  title: string
  value: string
  subtitle?: string
}

function KPI({ title, value, subtitle }: KPIProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="text-xs text-gray-500">{title}</div>
      <div className="mt-1 text-2xl font-semibold text-gray-900">{value}</div>
      {subtitle ? <div className="mt-1 text-xs text-gray-500">{subtitle}</div> : null}
    </div>
  )
}

export default function DashboardPage() {
  // demo month switcher
  const [monthIndex, setMonthIndex] = useState(0)
  const months = ['October 2025', 'September 2025', 'August 2025']

  const spendingTrend = useMemo(
    () => [
      { month: 'May', amount: 1200 },
      { month: 'Jun', amount: 1350 },
      { month: 'Jul', amount: 1600 },
      { month: 'Aug', amount: 1400 },
      { month: 'Sep', amount: 1500 },
      { month: 'Oct', amount: 3300 },
    ],
    []
  )

  const categoryData = useMemo(
    () => [
      { name: 'Housing', value: 38 },
      { name: 'Food', value: 22 },
      { name: 'Transport', value: 14 },
      { name: 'Entertainment', value: 10 },
      { name: 'Other', value: 16 },
    ],
    []
  )

  // recharts wants explicit colors (ok). If you want “auto”, remove Cell and Legend.
  const pieColors = ['#4F46E5', '#F97316', '#22C55E', '#EAB308', '#06B6D4']

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="rounded-xl bg-indigo-600 px-6 py-5 text-white">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Dashboard</h1>
            <p className="mt-1 text-white/80 text-sm">Welcome back, Demo User!</p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2">
            <button
              type="button"
              onClick={() => setMonthIndex((i) => Math.min(i + 1, months.length - 1))}
              className="rounded-md p-1 hover:bg-white/10"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="min-w-[120px] text-center text-sm font-medium">
              {months[monthIndex]}
            </div>

            <button
              type="button"
              onClick={() => setMonthIndex((i) => Math.max(i - 1, 0))}
              className="rounded-md p-1 hover:bg-white/10"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KPI title="Total Spent" value="$3,393.31" subtitle="Under budget by $1,606.69" />
        <KPI title="Monthly Budget" value="$5,000.00" subtitle="67% used" />
        <KPI title="Categories" value="9" subtitle="Active spending categories" />
        <KPI title="Recurring" value="5" subtitle="Active subscriptions" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Line chart */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-3">
            <div className="text-sm font-semibold text-gray-900">6-Month Spending Trend</div>
            <div className="text-xs text-gray-500">Total spend per month</div>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={spendingTrend}>
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="amount" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut chart */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-3">
            <div className="text-sm font-semibold text-gray-900">Spending by Category</div>
            <div className="text-xs text-gray-500">Share of monthly spend</div>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={2}
                >
                  {categoryData.map((_, idx) => (
                    <Cell key={idx} fill={pieColors[idx % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
