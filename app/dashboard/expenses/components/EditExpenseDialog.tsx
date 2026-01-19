'use client'

import { useEffect, useId, useState } from 'react'

type Expense = {
  id: string
  title: string
  description: string
  category: string
  amount: number
  created_at: string
}

type Updates = Pick<Expense, 'title' | 'description' | 'category' | 'amount'>

type Props = {
  open: boolean
  expense: Expense | null
  onCancel: () => void
  onSave: (updates: Updates) => void
}

export default function EditExpenseDialog({ open, expense, onCancel, onSave }: Props) {
  const titleId = useId()
  const descId = useId()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [amount, setAmount] = useState<string>('')

  useEffect(() => {
    if (!open || !expense) return
    setTitle(expense.title ?? '')
    setDescription(expense.description ?? '')
    setCategory(expense.category ?? '')
    setAmount(String(expense.amount ?? ''))
  }, [open, expense])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    document.addEventListener('keydown', onKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onCancel])

  if (!open || !expense) return null

  const parsedAmount = Number(amount)
  const amountValid = Number.isFinite(parsedAmount) && parsedAmount >= 0
  const titleValid = title.trim().length > 0
  const categoryValid = category.trim().length > 0
  const canSave = titleValid && categoryValid && amountValid

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descId}
      className="fixed inset-0 z-50 flex items-center justify-center"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onCancel}
        className="absolute inset-0 bg-black/40"
      />

      {/* Panel */}
      <div className="relative z-10 w-[92vw] max-w-lg rounded-lg bg-white shadow-lg">
        <div className="p-5">
          <h2 id={titleId} className="text-base font-semibold">
            Edit expense
          </h2>
          <p id={descId} className="mt-1 text-sm text-gray-600">
            Date is fixed and cannot be changed.
          </p>

          <div className="mt-4 grid gap-3">
            <div className="grid gap-1">
              <label className="text-xs text-gray-600">Category</label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm"
                placeholder="e.g. Food"
              />
            </div>

            <div className="grid gap-1">
              <label className="text-xs text-gray-600">Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm"
                placeholder="e.g. Lunch"
              />
            </div>

            <div className="grid gap-1">
              <label className="text-xs text-gray-600">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-[90px] w-full rounded-md border px-3 py-2 text-sm"
                placeholder="Optional details"
              />
            </div>

            <div className="grid gap-1">
              <label className="text-xs text-gray-600">Amount (₺)</label>
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputMode="decimal"
                className="w-full rounded-md border px-3 py-2 text-sm"
                placeholder="e.g. 250"
              />
              {!amountValid ? (
                <span className="text-xs text-red-600">
                  Amount must be a valid number (0 or more).
                </span>
              ) : null}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border px-3 py-2 text-sm hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={!canSave}
              onClick={() =>
                onSave({
                  title: title.trim(),
                  description: description.trim(),
                  category: category.trim(),
                  amount: parsedAmount,
                })
              }
              className="rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save changes
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
