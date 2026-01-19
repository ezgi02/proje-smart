'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Menu, X, LayoutDashboard, Receipt, Wallet, User, PanelLeft } from 'lucide-react'

type NavItem = {
  href: string
  label: string
  icon: React.ReactNode
}

const navItems: NavItem[] = [
  { href: '/dashboard/dashboard', label: 'DashboardPage', icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: '/dashboard/expenses', label: 'Expenses', icon: <Receipt className="h-4 w-4" /> },
  { href: '/dashboard/budgets', label: 'Budgets', icon: <Wallet className="h-4 w-4" /> },
  { href: '/dashboard/profile', label: 'Profile', icon: <User className="h-4 w-4" /> },
]

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  // mobile drawer open/close
  const [mobileOpen, setMobileOpen] = useState(false)

  // desktop collapse (icons-only)
  const [collapsed, setCollapsed] = useState(false)

  // close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  // esc + scroll lock only for mobile drawer
  useEffect(() => {
    if (!mobileOpen) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [mobileOpen])

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Top bar (mobile) */}
      <div className="sticky top-0 z-[60] border-b border-white/10 bg-black/70 backdrop-blur md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            className="inline-flex items-center justify-center rounded-md p-2 hover:bg-white/10"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <div className="font-semibold">ExpenseApp</div>
          <div className="w-9" />
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl">
        {/* Desktop sidebar (collapsible) */}
        <aside
          className={[
            'hidden md:flex md:min-h-screen md:flex-col md:border-r md:border-white/10 transition-all duration-200',
            collapsed ? 'md:w-16' : 'md:w-64',
          ].join(' ')}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-white/10 p-4">
            <div className="flex items-center gap-2 overflow-hidden">
              {/* Logo / App name */}
              <div className="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center text-xs font-semibold">
                EA
              </div>
              {!collapsed ? <div className="font-semibold">ExpenseApp</div> : null}
            </div>

            {/* Collapse button */}
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="rounded-md p-2 hover:bg-white/10"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand' : 'Collapse'}
            >
              <PanelLeft className="h-4 w-4" />
            </button>
          </div>

          {/* Nav */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                icon={item.icon}
                label={item.label}
                active={pathname === item.href}
                collapsed={collapsed}
              />
            ))}
          </nav>
        </aside>

        {/* Mobile drawer */}
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 md:hidden">
            {/* overlay */}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute inset-0 bg-black/60"
            />

            {/* panel */}
            <div className="absolute left-0 top-0 h-full w-[82vw] max-w-xs bg-black border-r border-white/10">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                <div className="font-semibold">ExpenseApp</div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md p-2 hover:bg-white/10"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="p-3 space-y-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.href}
                    href={item.href}
                    icon={item.icon}
                    label={item.label}
                    active={pathname === item.href}
                    onNavigate={() => setMobileOpen(false)}
                  />
                ))}
              </nav>
            </div>
          </div>
        ) : null}

        {/* Page content (full white page) */}
        <main className="flex-1 min-h-screen bg-white text-gray-900 p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}

function NavLink({
  href,
  icon,
  label,
  active,
  collapsed,
  onNavigate,
}: {
  href: string
  icon: React.ReactNode
  label: string
  active: boolean
  collapsed?: boolean
  onNavigate?: () => void
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={[
        'flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition',
        active ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white',
        collapsed ? 'justify-center' : '',
      ].join(' ')}
      title={collapsed ? label : undefined} // icons-only iken hover tooltip gibi
    >
      <span className="text-white/70">{icon}</span>
      {collapsed ? null : <span className="whitespace-nowrap">{label}</span>}
    </Link>
  )
}
