'use client'

import React from 'react'
import { Card } from './Card'

export interface StatCardProps {
  label: string
  value: React.ReactNode
  suffix?: React.ReactNode
  sublabel?: React.ReactNode
  sublabelClassName?: string
  valueClassName?: string
  icon?: React.ReactNode
  badge?: React.ReactNode
  trend?: {
    value: string
    isPositive?: boolean
  }
  compact?: boolean
  className?: string
}

export function StatCard({
  label,
  value,
  suffix,
  sublabel,
  sublabelClassName = '',
  valueClassName = '',
  icon,
  badge,
  trend,
  compact = false,
  className = '',
}: StatCardProps) {
  return (
    <Card
      padding={compact ? 'sm' : 'sm'}
      hoverable
      className={`flex flex-col justify-between ${className}`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</span>
        {icon && (
          <div className="w-7 h-7 rounded-lg bg-slate-50 dark:bg-slate-950/60 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 border border-slate-200/70 dark:border-slate-800">
            {icon}
          </div>
        )}
      </div>

      <div className="space-y-0.5">
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span
            className={`${
              compact ? 'text-xl font-semibold' : 'text-xl sm:text-2xl font-semibold'
            } text-ink tracking-tight tabular-nums leading-tight ${valueClassName}`}
          >
            {value}
          </span>
          {suffix && (
            <span className="text-[11px] font-normal text-ink-muted">{suffix}</span>
          )}
          {trend && (
            <span
              className={`text-[11px] font-medium ${
                trend.isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {trend.value}
            </span>
          )}
        </div>

        {sublabel && (
          <div
            className={`text-[11px] text-slate-500 dark:text-slate-400 truncate ${sublabelClassName}`}
            title={typeof sublabel === 'string' ? sublabel : undefined}
          >
            {sublabel}
          </div>
        )}
      </div>

      {badge && <div className="mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-800">{badge}</div>}
    </Card>
  )
}
