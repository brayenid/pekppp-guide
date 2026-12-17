'use client'

import React from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export interface PaginationProps {
  currentPage: number
  totalPages: number
  totalItems?: number
  pageSize?: number
  paramName?: string
  onPageChange?: (page: number) => void
  className?: string
}

function getPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const pages: (number | 'ellipsis')[] = [1]

  if (current > 3) {
    pages.push('ellipsis')
  }

  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)

  for (let i = start; i <= end; i++) {
    pages.push(i)
  }

  if (current < total - 2) {
    pages.push('ellipsis')
  }

  pages.push(total)
  return pages
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize = 6,
  paramName = 'page',
  onPageChange,
  className = ''
}: PaginationProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  if (totalItems === 0 || totalPages < 1) return null

  const goToPage = (page: number) => {
    const safePage = Math.min(Math.max(1, page), totalPages)
    if (safePage === currentPage) return

    if (onPageChange) {
      onPageChange(safePage)
      return
    }

    const params = new URLSearchParams(searchParams.toString())
    if (safePage <= 1) {
      params.delete(paramName)
    } else {
      params.set(paramName, String(safePage))
    }
    const qs = params.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: true })
  }

  const pages = getPageNumbers(currentPage, totalPages)
  const startItem = totalItems ? (currentPage - 1) * pageSize + 1 : null
  const endItem = totalItems ? Math.min(currentPage * pageSize, totalItems) : null

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200/80 dark:border-slate-800 ${className}`}>
      {/* Compact Range Info */}
      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        {totalItems !== undefined && startItem !== null && endItem !== null ? (
          <>
            Menampilkan <span className="font-semibold text-slate-800 dark:text-slate-200">{startItem}&ndash;{endItem}</span> dari{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{totalItems}</span> data
          </>
        ) : (
          <>
            Halaman <span className="font-semibold text-slate-800 dark:text-slate-200">{currentPage}</span> dari{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{totalPages}</span>
          </>
        )}
      </div>

      {/* Compact Numbered Controls */}
      <nav aria-label="Paginasi" className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={() => goToPage(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Halaman sebelumnya"
          className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer">
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {pages.map((p, idx) =>
          p === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="h-8 min-w-7 px-1 flex items-center justify-center text-xs text-slate-400 select-none">
              &hellip;
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => goToPage(p)}
              aria-current={p === currentPage ? 'page' : undefined}
              className={`h-8 min-w-8 px-2 rounded-lg text-xs font-medium tabular-nums transition-all cursor-pointer ${
                p === currentPage
                  ? 'bg-[#0d9488] text-white shadow-2xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
              }`}>
              {p}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => goToPage(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Halaman berikutnya"
          className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer">
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </nav>
    </div>
  )
}
