'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { Menu, LogIn, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { getCurrentUserAction, UserSession } from '../../actions/auth-actions'
import { NotificationBell } from './NotificationBell'
import { UserNavDropdown } from './UserNavDropdown'
import { useHeaderContext } from './HeaderContext'
import { useSidebarCollapse } from '../../lib/use-sidebar-collapse'

export function DashboardHeader({
  role = 'admin'
}: {
  role?: 'admin' | 'opd'
}) {
  const { headerConfig } = useHeaderContext()
  const { isCollapsed, toggleCollapse } = useSidebarCollapse()
  const [user, setUser] = useState<UserSession | null>(null)

  useEffect(() => {
    getCurrentUserAction().then(setUser)
  }, [])

  const handleToggleMobileMenu = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('toggle-dashboard-drawer'))
    }
  }

  return (
    <header className="h-14 bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-4 sm:px-6 flex items-center justify-between shrink-0 z-30 transition-colors">
      {/* Mobile: Hamburger & Active Page Title */}
      <div className="flex items-center gap-2.5 lg:hidden min-w-0">
        <button
          type="button"
          onClick={handleToggleMobileMenu}
          aria-label="Buka Menu Navigasi"
          className="w-9 h-9 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs">
          <Menu className="w-4 h-4" />
        </button>
        <span className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
          {headerConfig.title || (role === 'admin' ? 'Admin Dashboard' : 'Portal OPD')}
        </span>
      </div>

      {/* Desktop: Sidebar Toggle + Active Page Title */}
      <div className="hidden lg:flex items-center gap-3 min-w-0 flex-1 mr-4">
        <button
          type="button"
          onClick={toggleCollapse}
          title={isCollapsed ? 'Buka Sidebar (Ctrl+B)' : 'Tutup Sidebar (Ctrl+B)'}
          aria-label={isCollapsed ? 'Buka Sidebar' : 'Tutup Sidebar'}
          className="w-8 h-8 rounded-full bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-600 hover:text-slate-900 dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-800 dark:text-slate-300 dark:hover:text-slate-100 flex items-center justify-center transition-all active:scale-95 cursor-pointer shrink-0 shadow-2xs">
          {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
        <h1 className="text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight truncate">
          {headerConfig.title || (role === 'admin' ? 'Admin Dashboard' : 'Portal OPD')}
        </h1>
        {headerConfig.badge}
      </div>

      {/* Right Controls: Action Buttons (h-9) + Bell (h-9) + User Profile (h-9) */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Action Buttons Slot */}
        {headerConfig.actions && (
          <div className="hidden sm:flex items-center gap-2 shrink-0 [&_button:not(.dropdown-item)]:!h-9 [&_a:not(.dropdown-item)]:!h-9 [&_button:not(.dropdown-item)]:!px-3.5 [&_a:not(.dropdown-item)]:!px-3.5 [&_button:not(.dropdown-item)]:!text-xs [&_a:not(.dropdown-item)]:!text-xs [&_button:not(.dropdown-item)]:!rounded-full [&_a:not(.dropdown-item)]:!rounded-full [&_button:not(.dropdown-item)]:font-medium [&_a:not(.dropdown-item)]:font-medium [&_button:not(.dropdown-item)]:inline-flex [&_a:not(.dropdown-item)]:inline-flex [&_button:not(.dropdown-item)]:items-center [&_a:not(.dropdown-item)]:items-center [&_button:not(.dropdown-item)]:justify-center [&_a:not(.dropdown-item)]:justify-center [&_button:not(.dropdown-item)]:transition-all [&_a:not(.dropdown-item)]:transition-all [&_button:not(.dropdown-item)]:cursor-pointer [&_a:not(.dropdown-item)]:cursor-pointer [&_button:not(.dropdown-item)]:box-border [&_a:not(.dropdown-item)]:box-border [&_button.bg-brand:not(.dropdown-item)]:!bg-[#0d9488] [&_button.bg-brand:not(.dropdown-item)]:!text-white [&_button.bg-brand:not(.dropdown-item):hover]:!bg-[#0f766e] [&_button.bg-brand:not(.dropdown-item)]:!shadow-xs [&_button.bg-brand:not(.dropdown-item)]:!border-0 [&_button.bg-brand:not(.dropdown-item)_svg]:!text-white [&_button.bg-brand:not(.dropdown-item)_span]:!text-white [&_button:not(.bg-brand):not(.dropdown-item)]:!bg-white [&_button:not(.bg-brand):not(.dropdown-item)]:!text-slate-700 [&_button:not(.bg-brand):not(.dropdown-item):hover]:!bg-slate-50 [&_button:not(.bg-brand):not(.dropdown-item)]:!border [&_button:not(.bg-brand):not(.dropdown-item)]:!border-slate-200 [&_button:not(.bg-brand):not(.dropdown-item)_svg]:!text-slate-600 [&_button:not(.bg-brand):not(.dropdown-item)_span]:!text-slate-700 dark:[&_button:not(.bg-brand):not(.dropdown-item)]:!bg-slate-900 dark:[&_button:not(.bg-brand):not(.dropdown-item):hover]:!bg-slate-800 dark:[&_button:not(.bg-brand):not(.dropdown-item)]:!text-slate-200 dark:[&_button:not(.bg-brand):not(.dropdown-item)]:!border-slate-800 dark:[&_button:not(.bg-brand):not(.dropdown-item)_svg]:!text-slate-300 dark:[&_button:not(.bg-brand):not(.dropdown-item)_span]:!text-slate-200 [&_.dropdown-menu_button]:!h-auto [&_.dropdown-menu_button]:!px-3 [&_.dropdown-menu_button]:!py-2 [&_.dropdown-menu_button]:!rounded-xl [&_.dropdown-menu_button]:!bg-transparent [&_.dropdown-menu_button]:!border-0 [&_.dropdown-menu_button]:!text-ink [&_.dropdown-menu_button:hover]:!bg-surface-subtle [&_.dropdown-menu_button:hover]:!text-brand [&_.dropdown-menu_button_span]:!text-inherit [&_.dropdown-menu_svg]:![color:inherit]">
            {headerConfig.actions}
          </div>
        )}

        {/* Notification Bell */}
        {user && <NotificationBell variant="public" />}

        {/* User Account Dropdown */}
        {user ? (
          <UserNavDropdown user={user} variant="public" />
        ) : (
          <Link
            href="/login"
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-medium transition-all shadow-xs cursor-pointer">
            <LogIn className="w-3.5 h-3.5" />
            <span>Masuk</span>
          </Link>
        )}
      </div>
    </header>
  )
}
