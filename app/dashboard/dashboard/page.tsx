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
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'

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

type MonthItem = { label: string; start: Date; end: Date; key: string }
type ExpenseRow = { category_id: string | null; amount: number; created_at: string }
type BudgetRow = { amount: number; month: string } // budgets toplamı için yeterli
type CategoryRow = { id: string; name: string }

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function monthLabel(d: Date) {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(d)
}
function addMonths(d: Date, delta: number) {
  return new Date(d.getFullYear(), d.getMonth() + delta, 1)
}
function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}
function endOfMonthExclusive(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 1)
}
function toISODate(d: Date) {
  return d.toISOString().slice(0, 10)
}
function formatTRY(n: number) {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(n)
}
function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n))
}

export default function DashboardPage() {
  // build last 6 months list (including current month)
  const months = useMemo<MonthItem[]>(() => {
    const base = startOfMonth(new Date())
    const arr: MonthItem[] = []
    for (let i = 0; i < 6; i++) {
      const m = addMonths(base, -i)
      arr.push({
        label: monthLabel(m),
        start: startOfMonth(m),
        end: endOfMonthExclusive(m),
        key: monthKey(m), // YYYY-MM-01
      })
    }
    return arr
  }, [])

  const [monthIndex, setMonthIndex] = useState(0) // 0 = current month
  const selected = months[monthIndex]

  const [loading, setLoading] = useState(true)

  // computed data
  const [totalSpent, setTotalSpent] = useState(0)
  const [monthlyBudget, setMonthlyBudget] = useState(0)
  const [categoriesCount, setCategoriesCount] = useState(0)

  const [trendData, setTrendData] = useState<{ month: string; amount: number }[]>([])
  const [donutData, setDonutData] = useState<{ name: string; value: number }[]>([])

  const pieColors = ['#4F46E5', '#F97316', '#22C55E', '#EAB308', '#06B6D4', '#EF4444', '#A855F7', '#0EA5E9']

  // load dashboard data when month changes
  useEffect(() => {
    const run = async () => {
      setLoading(true)

      const { data: userRes } = await supabase.auth.getUser()
      const user = userRes?.user
      if (!user) {
        setLoading(false)
        return
      }

      // 1) Count categories
      const { data: cats } = await supabase
        .from('categories')
        .select('id')
        .eq('user_id', user.id)

      setCategoriesCount(cats?.length ?? 0)

      // 2) Fetch expenses for selected month (to compute spent + donut)
      const { data: exp } = await supabase
        .from('expenses')
        .select('category_id, amount, created_at')
        .eq('user_id', user.id)
        .gte('created_at', toISODate(selected.start))
        .lt('created_at', toISODate(selected.end))

      const expenses = (exp as ExpenseRow[]) ?? []
      const spent = expenses.reduce((a, r) => a + (Number(r.amount) || 0), 0)
      setTotalSpent(spent)

      // 3) Monthly budget = sum of budgets for that month
      const { data: b } = await supabase
        .from('budgets')
        .select('amount, month')
        .eq('user_id', user.id)
        .eq('month', selected.key)

      const budgets = (b as BudgetRow[]) ?? []
      const budgetSum = budgets.reduce((a, r) => a + (Number(r.amount) || 0), 0)
      setMonthlyBudget(budgetSum)

      // 4) Donut: group expenses by category_id then map to names
      const { data: catNames } = await supabase
        .from('categories')
        .select('id, name')
        .eq('user_id', user.id)

      const catMap = new Map<string, string>()
      ;((catNames as CategoryRow[]) ?? []).forEach((c) => catMap.set(c.id, c.name))

      const byCat: Record<string, number> = {}
      for (const r of expenses) {
        if (!r.category_id) continue
        byCat[r.category_id] = (byCat[r.category_id] ?? 0) + (Number(r.amount) || 0)
      }

      const donut = Object.entries(byCat)
        .map(([cid, value]) => ({
          name: catMap.get(cid) ?? 'Unknown',
          value,
        }))
        .sort((a, b) => b.value - a.value)

      setDonutData(donut)

      // 5) Trend: last 6 months totals (fetch per month; simple & reliable)
      const trend: { month: string; amount: number }[] = []
      for (const m of months) {
        const { data: expM } = await supabase
          .from('expenses')
          .select('amount, created_at')
          .eq('user_id', user.id)
          .gte('created_at', toISODate(m.start))
          .lt('created_at', toISODate(m.end))

        const totalM = ((expM as any[]) ?? []).reduce((a, r) => a + (Number(r.amount) || 0), 0)

        // short label (May, Jun...)
        const short = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(m.start)
        trend.push({ month: short, amount: totalM })
      }

      // months is [current, prev, ...] ; chart nicer oldest->newest
      setTrendData(trend.reverse())

      setLoading(false)
    }

    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthIndex])

  const remaining = monthlyBudget - totalSpent
  const usedPct = monthlyBudget > 0 ? (totalSpent / monthlyBudget) * 100 : 0

  const budgetSubtitle =
    monthlyBudget <= 0
      ? 'Set budgets to track progress'
      : `${Math.round(clamp(usedPct, 0, 999))}% used`

  const spentSubtitle =
    monthlyBudget <= 0
      ? 'Add budgets to compare'
      : remaining >= 0
      ? `Under budget by ${formatTRY(remaining)}`
      : `Over budget by ${formatTRY(Math.abs(remaining))}`

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="rounded-xl bg-indigo-600 px-6 py-5 text-white">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Dashboard</h1>
            <p className="mt-1 text-white/80 text-sm">Overview of your spending and budgets.</p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2">
            <button
              type="button"
              onClick={() => setMonthIndex((i) => Math.min(i + 1, months.length - 1))}
              className="rounded-md p-1 hover:bg-white/10"
              aria-label="Previous month"
              disabled={monthIndex === months.length - 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="min-w-[160px] text-center text-sm font-medium">
              {selected?.label ?? ''}
            </div>

            <button
              type="button"
              onClick={() => setMonthIndex((i) => Math.max(i - 1, 0))}
              className="rounded-md p-1 hover:bg-white/10"
              aria-label="Next month"
              disabled={monthIndex === 0}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-6 text-gray-600">
          Loading dashboard...
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <KPI title="Total Spent" value={formatTRY(totalSpent)} subtitle={spentSubtitle} />
            <KPI title="Monthly Budget" value={formatTRY(monthlyBudget)} subtitle={budgetSubtitle} />
            <KPI title="Categories" value={String(categoriesCount)} subtitle="Your defined categories" />
            <KPI title="Remaining" value={formatTRY(remaining)} subtitle="Budget - spent" />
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
                  <LineChart data={trendData}>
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
                <div className="text-xs text-gray-500">Share of selected month spend</div>
              </div>

              <div className="h-72">
                {donutData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-gray-500 text-sm">
                    No expenses in this month.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={60}
                        outerRadius={95}
                        paddingAngle={2}
                      >
                        {donutData.map((_, idx) => (
                          <Cell key={idx} fill={pieColors[idx % pieColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
