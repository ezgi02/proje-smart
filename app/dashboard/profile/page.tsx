'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { LogOut, Mail, User, Shield } from 'lucide-react'

type ProfileState = {
  email: string
  userId: string
  createdAt?: string
}

function initialsFromEmail(email: string) {
  const name = email.split('@')[0] || 'U'
  const parts = name.split(/[._-]/).filter(Boolean)
  const first = (parts[0]?.[0] ?? name[0] ?? 'U').toUpperCase()
  const second = (parts[1]?.[0] ?? name[1] ?? '').toUpperCase()
  return (first + second).slice(0, 2)
}

export default function ProfilePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<ProfileState | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const run = async () => {
      setLoading(true)
      setError(null)

      const { data, error } = await supabase.auth.getUser()
      if (error || !data.user) {
        setError('You are not logged in.')
        setProfile(null)
        setLoading(false)
        return
      }

      setProfile({
        email: data.user.email ?? '',
        userId: data.user.id,
        createdAt: data.user.created_at,
      })
      setLoading(false)
    }

    run()
  }, [])

  const initials = useMemo(() => (profile?.email ? initialsFromEmail(profile.email) : 'U'), [profile])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (loading) return <div className="p-6">Loading...</div>

  if (!profile) {
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="text-gray-600">{error ?? 'No profile data.'}</p>
        <button
          onClick={() => router.push('/login')}
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800"
        >
          Go to Login
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="mt-1 text-gray-600">Manage your account details and security.</p>
      </div>

      {/* Profile card */}
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gray-900 text-white flex items-center justify-center text-lg font-semibold">
              {initials}
            </div>

            <div>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <User className="h-4 w-4" />
                Account
              </div>
              <div className="mt-1 text-lg font-semibold text-gray-900">{profile.email}</div>
              <div className="mt-1 text-xs text-gray-500 break-all">User ID: {profile.userId}</div>
              {profile.createdAt ? (
                <div className="mt-1 text-xs text-gray-500">
                  Joined: {new Date(profile.createdAt).toLocaleDateString()}
                </div>
              ) : null}
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>

      {/* Sections */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Account */}
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <Mail className="h-4 w-4" />
            Account
          </div>
          <div className="mt-3 space-y-2 text-sm text-gray-700">
            <div className="flex items-center justify-between rounded-lg bg-gray-50 p-3">
              <span className="text-gray-600">Email</span>
              <span className="font-medium">{profile.email}</span>
            </div>
            <p className="text-xs text-gray-500">
              Email changes are usually handled via Supabase settings / verification flow.
            </p>
          </div>
        </div>

        {/* Security */}
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <Shield className="h-4 w-4" />
            Security
          </div>

          <div className="mt-3 space-y-3">
            <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
              <div className="font-medium text-gray-900">Session</div>
              <div className="mt-1 text-xs text-gray-500">
                If you’re on a shared device, use Logout to end the session.
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
