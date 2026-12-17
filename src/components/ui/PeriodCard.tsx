'use client'

import React from 'react'
import Link from 'next/link'
import {
  Building2,
  CheckCircle2,
  Award,
  Unlock,
  Lock,
  Globe,
  EyeOff,
  Pencil,
  Trash2,
  ArrowRight,
} from 'lucide-react'
import { Card } from './Card'
import { Badge } from './Badge'

export interface PeriodCardData {
  id: string
  year: number
  title?: string | null
  isOpen: boolean
  isPublished?: boolean
  targetF03Quota?: number | null
  f03CalculationMethod?: string | null
  publishedAt?: Date | string | null
  createdAt?: Date | string | null
}

export interface PeriodCardStats {
  lokusCount: number
  finishedCount: number
  avgIpp: number
}

export interface PeriodCardProps {
  period: PeriodCardData
  stats: PeriodCardStats
  onToggleOpen?: (period: PeriodCardData) => void
  onTogglePublish?: (period: PeriodCardData) => void
  onEdit?: (period: PeriodCardData) => void
  onDelete?: (period: PeriodCardData) => void
  href?: string
}

export function PeriodCard({
  period,
  stats,
  onToggleOpen,
  onTogglePublish,
  onEdit,
  onDelete,
  href,
}: PeriodCardProps) {
  const completionPercent =
    stats.lokusCount > 0
      ? Math.round((stats.finishedCount / stats.lokusCount) * 100)
      : 0

  const targetHref = href || `/admin/periode/${period.year}`

  return (
    <Card
      variant={period.isOpen ? 'active' : 'default'}
      padding="md"
      hoverable
      className="flex flex-col justify-between"
    >
      {/* Card Header & Content */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-2xl font-semibold tracking-tight text-ink tabular-nums leading-none">
              {period.year}
            </span>
            <p className="text-[11px] text-ink-muted truncate mt-1">
              {period.title || `Evaluasi Terpadu Tahun ${period.year}`}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Badge
              variant={period.isOpen ? 'success' : 'neutral'}
              dot
              pulseDot={period.isOpen}
              size="sm"
            >
              {period.isOpen ? 'Aktif' : 'Tutup'}
            </Badge>
            <Badge
              variant={period.isPublished ? 'info' : 'neutral'}
              size="sm"
            >
              {period.isPublished ? 'Publik' : 'Internal'}
            </Badge>
          </div>
        </div>

        {/* Compact Metrics Grid */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-slate-50/90 dark:bg-slate-950/60 px-2.5 py-2 rounded-lg border border-slate-200/70 dark:border-slate-800/80">
            <div className="text-[10px] text-ink-muted flex items-center gap-1">
              <Building2 className="w-3 h-3 shrink-0" />
              <span>Lokus</span>
            </div>
            <div className="text-base font-semibold text-ink tabular-nums mt-0.5 leading-tight">
              {stats.lokusCount}
            </div>
          </div>

          <div className="bg-slate-50/90 dark:bg-slate-950/60 px-2.5 py-2 rounded-lg border border-slate-200/70 dark:border-slate-800/80">
            <div className="text-[10px] text-ink-muted flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Selesai</span>
            </div>
            <div className="text-base font-semibold text-ink tabular-nums mt-0.5 leading-tight">
              {stats.finishedCount}
            </div>
          </div>

          <div className="bg-slate-50/90 dark:bg-slate-950/60 px-2.5 py-2 rounded-lg border border-slate-200/70 dark:border-slate-800/80">
            <div className="text-[10px] text-ink-muted flex items-center gap-1">
              <Award className="w-3 h-3 text-brand shrink-0" />
              <span>Rata IPP</span>
            </div>
            <div className="text-base font-semibold text-ink tabular-nums mt-0.5 leading-tight">
              {stats.avgIpp > 0 ? stats.avgIpp.toFixed(2) : '-'}
            </div>
          </div>
        </div>

        {/* Slim Progress bar */}
        {stats.lokusCount > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-ink-muted">
              <span>Progres Evaluasi</span>
              <span className="font-semibold text-ink tabular-nums">{completionPercent}%</span>
            </div>
            <div className="w-full h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0d9488] dark:bg-[#2dd4bf] rounded-full transition-all duration-300"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Compact Footer Actions */}
      <div className="mt-3.5 pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {onToggleOpen && (
            <button
              type="button"
              onClick={() => onToggleOpen(period)}
              title={period.isOpen ? 'Tutup Pengisian Tahun Ini' : 'Buka & Aktifkan Tahun Ini'}
              className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {period.isOpen ? (
                <Unlock className="w-3.5 h-3.5 text-brand" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-ink-muted" />
              )}
            </button>
          )}

          {onTogglePublish && (
            <button
              type="button"
              onClick={() => onTogglePublish(period)}
              title={
                period.isPublished
                  ? 'Tarik Publikasi (Sembunyikan dari Publik)'
                  : 'Publikasikan Hasil Penilaian ke Publik'
              }
              className={`w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center transition-colors cursor-pointer ${
                period.isPublished
                  ? 'text-brand hover:bg-brand-light'
                  : 'text-ink-muted hover:text-ink hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {period.isPublished ? (
                <Globe className="w-3.5 h-3.5 text-brand" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-ink-muted" />
              )}
            </button>
          )}

          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(period)}
              title="Edit Tahun Penilaian"
              className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-ink-muted hover:text-brand hover:bg-brand-light transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(period)}
              title="Hapus Tahun Penilaian"
              className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-ink-muted hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Open Year Dashboard Link */}
        <Link
          href={targetHref}
          className="inline-flex items-center justify-center gap-1 h-7 px-3 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-[11px] font-medium transition-colors cursor-pointer shrink-0"
        >
          <span>Buka</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </Card>
  )
}
