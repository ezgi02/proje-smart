'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import AddExpenseModal from './components/AddExpenseModal'
import ExpenseTable from './components/ExpenseTable'

type Expense = {
  id: string
  title: string
  description: string
  category: string
  amount: number
  created_at: string
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)

  // ✅ BURASI DIŞARIDA
  const fetchExpenses = async () => {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error(error)
    } else {
      setExpenses(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    fetchExpenses()
  }, [])
  
  const handleDelete = async (id: string) => {
  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', id)

  if (!error) {
    fetchExpenses()
  }
}

const handleUpdate = async (
  id: string,
  updates: Pick<Expense, 'title' | 'description' | 'category' | 'amount'>
) => {
  const { error } = await supabase
    .from('expenses')
    .update(updates) // ✅ created_at yok, değişmez
    .eq('id', id)

  if (!error) {
    fetchExpenses()
  } else {
    console.error(error)
  }
}

  if (loading) return <div className="p-6">Loading...</div>

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="text-muted-foreground">
            Manage and track your expenses
          </p>
        </div>

        {/* ✅ ADD MODAL */}
        <AddExpenseModal onSuccess={fetchExpenses} />
      </div>

      {/* <pre className="bg-gray-100 p-4 rounded">
        {JSON.stringify(expenses, null, 2)}
      </pre> */}
      <ExpenseTable
  expenses={expenses}
  onDelete={handleDelete}
  onUpdate={handleUpdate}
/>

    </div>
  )
}
