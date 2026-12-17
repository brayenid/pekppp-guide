'use client'

import React from 'react'

export interface TableShellProps {
  children: React.ReactNode
  footer?: React.ReactNode
  loading?: boolean
  className?: string
}

/**
 * Reusable compact table container matching the main Slate/White/Tosca dashboard design
 */
export function TableShell({
  children,
  footer,
  loading = false,
  className = ''
}: TableShellProps) {
  return (
    <div
      className={`relative rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden ${className}`}>
      {loading && (
        <div className="absolute inset-0 z-20 bg-white/60 dark:bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
          <div className="w-5 h-5 border-2 border-[#0d9488]/30 border-t-[#0d9488] rounded-full animate-spin" />
        </div>
      )}
      <div className="overflow-x-auto">{children}</div>
      {footer && (
        <div className="px-4 py-2.5 bg-slate-50/60 dark:bg-slate-950/40 border-t border-slate-200/80 dark:border-slate-800">
          {footer}
        </div>
      )}
    </div>
  )
}
