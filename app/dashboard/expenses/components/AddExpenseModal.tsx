'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Props = {
  onSuccess: () => void
}

type Category = {
  id: string
  name: string
}

export default function AddExpenseModal({ onSuccess }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  // form states
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')

  // categories
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryId, setCategoryId] = useState('')
  const [catLoading, setCatLoading] = useState(false)

  // fetch categories when modal opens
  useEffect(() => {
    if (!open) return

    const fetchCategories = async () => {
      setCatLoading(true)
      const { data, error } = await supabase
        .from('categories')
        .select('id, name')
        .order('name', { ascending: true })

      if (!error && data) {
        setCategories(data as Category[])
        // otomatik ilk kategoriyi seçmek istersen:
        // if (!categoryId && data.length) setCategoryId(data[0].id)
      }

      setCatLoading(false)
    }

    fetchCategories()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const closeModal = () => {
    setOpen(false)
    setTitle('')
    setDescription('')
    setAmount('')
    setCategoryId('')
  }

  const handleSubmit = async () => {
    // basic validation
    if (!title.trim()) return alert('Title is required.')
    if (!categoryId) return alert('Please select a category.')
    if (!amount || Number(amount) <= 0) return alert('Amount must be greater than 0.')

    setLoading(true)

    const { data: userRes, error: userErr } = await supabase.auth.getUser()
    const user = userRes?.user

    if (userErr || !user) {
      setLoading(false)
      return alert('You must be logged in.')
    }

    const { error } = await supabase.from('expenses').insert({
      user_id: user.id,
      title: title.trim(),
      description: description.trim(),
      category_id: categoryId, // ✅ artık text değil
      amount: Number(amount),
    })

    setLoading(false)

    if (error) {
      alert(error.message)
      return
    }

    closeModal()
    onSuccess()
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="px-4 py-2 bg-black text-white rounded"
      >
        + Add Expense
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white p-6 rounded w-full max-w-md space-y-4">
            <h2 className="text-lg font-semibold">Add Expense</h2>

            <input
              placeholder="Title"
              className="w-full border p-2 rounded"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <input
              placeholder="Description"
              className="w-full border p-2 rounded"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            {/* Category dropdown */}
            <div className="space-y-1">
              <label className="text-sm text-gray-600">Category</label>

              <select
                className="w-full border p-2 rounded bg-white"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                disabled={catLoading}
              >
                <option value="">
                  {catLoading ? 'Loading categories...' : 'Select category'}
                </option>

                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              {!catLoading && categories.length === 0 && (
                <p className="text-xs text-red-600">
                  No categories found. Please create a category first.
                </p>
              )}
            </div>

            <input
              type="number"
              placeholder="Amount"
              className="w-full border p-2 rounded"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min={0}
              step="0.01"
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={closeModal}
                className="px-4 py-2 border rounded"
                disabled={loading}
              >
                Cancel
              </button>

              <button
                onClick={handleSubmit}
                disabled={loading || catLoading}
                className="px-4 py-2 bg-black text-white rounded"
              >
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
