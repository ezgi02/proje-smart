'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import { Trash2, Pencil } from 'lucide-react'
import EditExpenseDialog from './EditExpenseDialog'

type Expense = {
  id: string
  title: string
  description: string
  category: string
  amount: number
  created_at: string
}

type Props = {
  expenses: Expense[]
  onDelete: (id: string) => void
  onUpdate: (
    id: string,
    updates: Pick<Expense, 'title' | 'description' | 'category' | 'amount'>
  ) => void
}

function ConfirmDialog({
  open,
  title,
  description,
  confirmText = 'Delete',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const titleId = useId()
  const descId = useId()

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

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      className="fixed inset-0 z-50 flex items-center justify-center"
    >
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onCancel}
        className="absolute inset-0 bg-black/40"
      />

      <div className="relative z-10 w-[92vw] max-w-md rounded-lg bg-white shadow-lg">
        <div className="p-5">
          <h2 id={titleId} className="text-base font-semibold">
            {title}
          </h2>
          {description ? (
            <p id={descId} className="mt-2 text-sm text-gray-600">
              {description}
            </p>
          ) : null}

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-md border px-3 py-2 text-sm hover:bg-gray-50"
            >
              {cancelText}
            </button>

            <button
              type="button"
              onClick={onConfirm}
              className="rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ExpenseTable({ expenses, onDelete, onUpdate }: Props) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [editOpen, setEditOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)

  const selectedExpense = useMemo(
    () => expenses.find((e) => e.id === selectedId) ?? null,
    [expenses, selectedId]
  )

  const editExpense = useMemo(
    () => expenses.find((e) => e.id === editId) ?? null,
    [expenses, editId]
  )

  const requestDelete = (id: string) => {
    setSelectedId(id)
    setConfirmOpen(true)
  }

  const cancelDelete = () => {
    setConfirmOpen(false)
    setSelectedId(null)
  }

  const confirmDelete = () => {
    if (selectedId) onDelete(selectedId)
    cancelDelete()
  }

  const requestEdit = (id: string) => {
    setEditId(id)
    setEditOpen(true)
  }

  const cancelEdit = () => {
    setEditOpen(false)
    setEditId(null)
  }

  const saveEdit = (
    updates: Pick<Expense, 'title' | 'description' | 'category' | 'amount'>
  ) => {
    if (editId) onUpdate(editId, updates) // created_at hiç değişmiyor
    cancelEdit()
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-3 text-left">Date</th>
            <th className="p-3 text-left">Category</th>
            <th className="p-3 text-left">Title</th>
            <th className="p-3 text-left">Description</th>
            <th className="p-3 text-right">Amount</th>
            <th className="p-3 text-center">Actions</th>
          </tr>
        </thead>

        <tbody>
          {expenses.map((expense) => (
            <tr key={expense.id} className="border-t align-top">
              <td className="p-3">
                {new Date(expense.created_at).toLocaleDateString()}
              </td>

              <td className="p-3">
                <span className="px-2 py-1 text-xs rounded bg-gray-200">
                  {expense.category}
                </span>
              </td>

              <td className="p-3">{expense.title}</td>

              <td
                className="p-3 text-gray-600 max-w-xs truncate"
                title={expense.description}
              >
                {expense.description || <span className="text-gray-400">—</span>}
              </td>

              <td className="p-3 text-right font-medium">₺{expense.amount}</td>

              <td className="p-3">
                <div className="flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() => requestEdit(expense.id)}
                    className="inline-flex items-center justify-center rounded-md p-2 hover:bg-gray-100"
                    aria-label="Edit expense"
                    title="Edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => requestDelete(expense.id)}
                    className="inline-flex items-center justify-center rounded-md p-2 hover:bg-gray-100"
                    aria-label="Delete expense"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {expenses.length === 0 && (
        <div className="p-6 text-center text-gray-500">No expenses found</div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="🗑️ Are you sure?"
        description="This action will permanently delete this expense."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />

      <EditExpenseDialog
        open={editOpen}
        expense={editExpense}
        onCancel={cancelEdit}
        onSave={saveEdit}
      />
    </div>
  )
}
