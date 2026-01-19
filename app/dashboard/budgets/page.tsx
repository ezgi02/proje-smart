'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Plus, Trash2 } from 'lucide-react'

type Category = { id: string; name: string }
type BudgetRow = { id: string; category_id: string; month: string; amount: number }
type SpentRow = { category_id: string; spent: number }

function monthStartISO(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), 1)
  return x.toISOString().slice(0, 10) // YYYY-MM-DD
}
function monthEndISO(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth() + 1, 1)
  return x.toISOString().slice(0, 10) // next month start
}
function formatTRY(n: number) {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(n)
}
function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n))
}

export default function BudgetsPage() {
  const [loading, setLoading] = useState(true)

  const [categories, setCategories] = useState<Category[]>([])
  const [budgets, setBudgets] = useState<BudgetRow[]>([])
  const [spentByCategory, setSpentByCategory] = useState<Record<string, number>>({})

  // Add budget modal state (simple inline form)
  const [catId, setCatId] = useState('')
  const [amount, setAmount] = useState('')
  const [saving, setSaving] = useState(false)

  // month selector (MVP: current month only)
  const month = useMemo(() => monthStartISO(new Date()), [])
  const start = useMemo(() => monthStartISO(new Date()), [])
  const end = useMemo(() => monthEndISO(new Date()), [])

  const fetchAll = async () => {
    setLoading(true)

    const { data: userRes } = await supabase.auth.getUser()
    const user = userRes?.user
    if (!user) {
      setLoading(false)
      return
    }

    // 1) categories
    const { data: cats } = await supabase
      .from('categories')
      .select('id, name')
      .order('name', { ascending: true })

    setCategories((cats as Category[]) ?? [])

    // 2) budgets for this month
    const { data: b } = await supabase
      .from('budgets')
      .select('id, category_id, month, amount')
      .eq('user_id', user.id)
      .eq('month', month)
      .order('created_at', { ascending: false })

    setBudgets((b as BudgetRow[]) ?? [])

    // 3) expenses for this month → compute spent by category in JS
    const { data: exp } = await supabase
      .from('expenses')
      .select('category_id, amount, created_at')
      .eq('user_id', user.id)
      .gte('created_at', start)
      .lt('created_at', end)

    const map: Record<string, number> = {}
    for (const row of (exp as any[]) ?? []) {
      const cid = row.category_id as string
      const amt = Number(row.amount) || 0
      if (!cid) continue
      map[cid] = (map[cid] ?? 0) + amt
    }
    setSpentByCategory(map)

    setLoading(false)
  }

  useEffect(() => {
    fetchAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const categoryName = useMemo(() => {
    const m = new Map<string, string>()
    categories.forEach((c) => m.set(c.id, c.name))
    return m
  }, [categories])

  const totals = useMemo(() => {
    const totalLimit = budgets.reduce((a, b) => a + Number(b.amount || 0), 0)
    const totalSpent = Object.values(spentByCategory).reduce((a, b) => a + (b || 0), 0)
    return { totalLimit, totalSpent, remaining: totalLimit - totalSpent }
  }, [budgets, spentByCategory])

  const handleAddBudget = async () => {
    if (!catId) return alert('Please select a category.')
    if (!amount || Number(amount) <= 0) return alert('Amount must be greater than 0.')

    setSaving(true)
    const { data: userRes } = await supabase.auth.getUser()
    const user = userRes?.user
    if (!user) {
      setSaving(false)
      return alert('You must be logged in.')
    }

    // same category+month should be unique → upsert is perfect
    const { error } = await supabase.from('budgets').upsert(
      {
        user_id: user.id,
        category_id: catId,
        month,
        amount: Number(amount),
      },
      { onConflict: 'user_id,category_id,month' }
    )

    setSaving(false)

    if (error) return alert(error.message)

    setCatId('')
    setAmount('')
    fetchAll()
  }

  const handleDeleteBudget = async (id: string) => {
    const { error } = await supabase.from('budgets').delete().eq('id', id)
    if (error) return alert(error.message)
    fetchAll()
  }

  if (loading) return <div className="p-6">Loading...</div>

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Budgets</h1>
        <p className="mt-1 text-gray-600">Set monthly limits per category and track progress.</p>
      </div>

      {/* Add Budget */}
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="text-sm font-semibold">Add / Update Budget (this month)</div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            className="w-full rounded-lg border border-gray-200 p-2"
            value={catId}
            onChange={(e) => setCatId(e.target.value)}
          >
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            type="number"
            className="w-full rounded-lg border border-gray-200 p-2"
            placeholder="Budget amount (₺)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            min={0}
            step="0.01"
          />

          <button
            onClick={handleAddBudget}
            disabled={saving || categories.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Budget'}
          </button>
        </div>

        {categories.length === 0 && (
          <p className="mt-2 text-xs text-red-600">
            No categories found. Create categories first.
          </p>
        )}
      </div>

      {/* Totals */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="text-xs text-gray-500">Total Budget (this month)</div>
          <div className="mt-1 text-xl font-semibold">{formatTRY(totals.totalLimit)}</div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="text-xs text-gray-500">Spent (this month)</div>
          <div className="mt-1 text-xl font-semibold">{formatTRY(totals.totalSpent)}</div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="text-xs text-gray-500">Remaining</div>
          <div className="mt-1 text-xl font-semibold">{formatTRY(totals.remaining)}</div>
          <div className="mt-2 h-2 w-full rounded-full bg-gray-200">
            <div
              className="h-2 rounded-full bg-gray-900"
              style={{
                width: `${clamp(
                  (totals.totalSpent / Math.max(1, totals.totalLimit)) * 100,
                  0,
                  100
                )}%`,
              }}
            />
          </div>
          <div className="mt-1 text-xs text-gray-500">
            {Math.round((totals.totalSpent / Math.max(1, totals.totalLimit)) * 100) || 0}% used
          </div>
        </div>
      </div>

      {/* List */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
          <div className="text-sm font-semibold">Category Budgets (this month)</div>
          <div className="text-xs text-gray-500">{budgets.length} budgets</div>
        </div>

        {budgets.length === 0 ? (
          <div className="p-6 text-center text-gray-500">No budgets yet. Add one above.</div>
        ) : (
          <div className="divide-y divide-gray-200">
            {budgets.map((b) => {
              const name = categoryName.get(b.category_id) ?? 'Unknown'
              const spent = spentByCategory[b.category_id] ?? 0
              const pct = (spent / Math.max(1, b.amount)) * 100
              const over = spent > b.amount

              return (
                <div
                  key={b.id}
                  className="grid grid-cols-1 gap-3 px-4 py-4 md:grid-cols-12 md:items-center"
                >
                  <div className="md:col-span-3">
                    <div className="font-medium">{name}</div>
                    <div className="text-xs text-gray-500">
                      Limit: {formatTRY(Number(b.amount))}
                    </div>
                  </div>

                  <div className="md:col-span-7">
                    <div className="h-2 w-full rounded-full bg-gray-200">
                      <div
                        className={`h-2 rounded-full ${over ? 'bg-red-600' : 'bg-gray-900'}`}
                        style={{ width: `${clamp(pct, 0, 100)}%` }}
                      />
                    </div>

                    <div className="mt-1 flex items-center justify-between text-xs">
                      <span className="text-gray-600">Spent: {formatTRY(spent)}</span>
                      <span className={over ? 'text-red-600 font-medium' : 'text-gray-600'}>
                        {Math.round(pct)}% {over ? '(Over budget)' : ''}
                      </span>
                    </div>
                  </div>

                  <div className="md:col-span-2 flex justify-end">
                    <button
                      onClick={() => handleDeleteBudget(b.id)}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                      title="Delete budget"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
