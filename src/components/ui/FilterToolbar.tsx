'use client'

import React from 'react'
import { Search, X } from 'lucide-react'

export interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

/**
 * Reusable compact pill search input
 */
export function SearchInput({
  value,
  onChange,
  placeholder = 'Cari...',
  className = ''
}: SearchInputProps) {
  return (
    <div className={`relative shrink-0 flex items-center ${className}`}>
      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-8 w-32 sm:w-40 focus:w-48 transition-all pl-7 pr-6 text-xs rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0d9488] dark:focus:border-[#2dd4bf] shadow-2xs leading-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Hapus pencarian"
          className="absolute right-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  )
}

export interface FilterSelectOption {
  value: string
  label: string
}

export interface FilterSelectItem {
  id: string
  value: string
  onChange: (value: string) => void
  options: FilterSelectOption[]
  ariaLabel?: string
}

/**
 * Reusable compact segmented filter pill (1..N selects joined cleanly)
 */
export function FilterSelectGroup({
  filters,
  className = ''
}: {
  filters: FilterSelectItem[]
  className?: string
}) {
  return (
    <div
      className={`inline-flex items-center h-8 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs shrink-0 overflow-hidden divide-x divide-slate-200 dark:divide-slate-800 ${className}`}>
      {filters.map((f) => (
        <select
          key={f.id}
          value={f.value}
          onChange={(e) => f.onChange(e.target.value)}
          aria-label={f.ariaLabel || f.id}
          className="h-full px-2.5 bg-transparent text-[11px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors">
          {f.options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
              {opt.label}
            </option>
          ))}
        </select>
      ))}
    </div>
  )
}

export function FilterToolbar({
  children,
  className = ''
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`flex items-center gap-2 flex-nowrap overflow-x-auto overflow-y-hidden no-scrollbar py-0.5 shrink-0 ${className}`}>
      {children}
    </div>
  )
}
