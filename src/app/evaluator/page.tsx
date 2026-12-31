// src/app/evaluator/page.tsx
import { db } from '../../services/db'
import { requireEvaluatorOrAdmin } from '../../services/auth-guard'
import { PageHeader } from '../../components/ui/PageHeader'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import Link from 'next/link'
import {
  ClipboardCheck,
  Building2,
  FileText,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock
} from 'lucide-react'
import { Metadata } from 'next'

export const revalidate = 0

export const metadata: Metadata = {
  title: 'Dashboard Evaluator - PEKPPP.ext'
}

export default async function EvaluatorDashboardPage({
  searchParams
}: {
  searchParams?: Promise<{ tahun?: string }>
}) {
  const user = await requireEvaluatorOrAdmin()
  const resolvedSearchParams = await searchParams

  const periods = await db.evaluationPeriod.findMany({
    orderBy: { year: 'desc' },
    select: { year: true, title: true, isOpen: true }
  })

  const availableYears =
    periods.length > 0 ? periods.map((p) => p.year) : [new Date().getFullYear()]
  const activePeriodYear = periods.find((p) => p.isOpen)?.year || availableYears[0]
  const selectedYear = resolvedSearchParams?.tahun
    ? parseInt(resolvedSearchParams.tahun, 10) || activePeriodYear
    : activePeriodYear

  const assignments = await db.evaluatorAssignment.findMany({
    where: {
      userId: user.id,
      year: selectedYear
    },
    include: {
      unit: {
        include: {
          category: true,
          evaluations: {
            where: { year: selectedYear },
            include: {
              scores: {
                select: { score: true, f01Submitted: true }
              }
            }
          }
        }
      }
    },
    orderBy: {
      unit: { name: 'asc' }
    }
  })

  const rows = assignments.map((asgn) => {
    const ev = asgn.unit.evaluations[0] || null
    const totalIndicators = ev?.scores.length || 31
    const scoredCount = ev ? ev.scores.filter((s) => s.score !== null).length : 0
    const f01Count = ev ? ev.scores.filter((s) => s.f01Submitted).length : 0
    return {
      assignmentId: asgn.id,
      unit: asgn.unit,
      evaluation: ev,
      totalIndicators,
      scoredCount,
      f01Count,
      isComplete: ev ? scoredCount >= totalIndicators && totalIndicators > 0 : false
    }
  })

  const completedCount = rows.filter((r) => r.isComplete).length

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<ClipboardCheck className="w-5 h-5 text-brand" />}
        title="Dashboard Evaluator"
        description={`Selamat datang, ${user.fullName}. Berikut daftar lokus yang menjadi jatah penilaian Anda pada tahun ${selectedYear}.`}
      />

      {/* Filter Tahun & Ringkasan */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
            <Calendar className="w-3.5 h-3.5 text-brand" />
            Tahun Evaluasi:
          </span>
          {availableYears.map((y) => (
            <Link
              key={y}
              href={`/evaluator?tahun=${y}`}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                y === selectedYear
                  ? 'bg-brand text-white border-brand shadow-2xs'
                  : 'bg-surface text-ink-secondary border-stroke/60 hover:bg-surface-subtle'
              }`}>
              {y}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Badge variant="neutral" size="sm">
            Total Jatah: {rows.length} Lokus
          </Badge>
          <Badge variant="success" size="sm">
            Selesai Dinilai: {completedCount}/{rows.length}
          </Badge>
        </div>
      </div>

      {/* Daftar Lokus Penugasan */}
      {rows.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <Building2 className="w-8 h-8 text-ink-muted/50 mx-auto" />
          <h3 className="text-sm font-bold text-ink">
            Belum Ada Jatah Lokus di Tahun {selectedYear}
          </h3>
          <p className="text-xs text-ink-muted max-w-md mx-auto">
            Super Admin belum menugaskan lokus penilaian untuk akun Anda pada tahun {selectedYear}.
            Silakan hubungi Super Admin Bagian Organisasi atau pilih tahun evaluasi lain.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {rows.map((row) => {
            const ev = row.evaluation
            return (
              <Card
                key={row.assignmentId}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-brand/40 transition-colors">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-ink truncate">{row.unit.name}</h3>
                    {row.unit.category?.name && (
                      <Badge variant="neutral" size="sm">
                        {row.unit.category.name}
                      </Badge>
                    )}
                    {row.isComplete ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        F-02 Lengkap
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <Clock className="w-3 h-3" />
                        Progres F-02: {row.scoredCount}/{row.totalIndicators}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-ink-muted flex-wrap">
                    <span>
                      F-01 Terisi: <strong className="text-ink">{row.f01Count}/{row.totalIndicators}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Skor F-02:{' '}
                      <strong className="text-ink">
                        {ev ? Number(ev.scale5 || 0).toFixed(2) : '0.00'}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      IPP Akhir:{' '}
                      <strong className="text-brand">
                        {ev ? Number(ev.finalIppScore || 0).toFixed(2) : '0.00'}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {ev?.id && (
                    <Link href={`/evaluasi/${row.unit.id}/berita-acara?tahun=${selectedYear}`}>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        leftIcon={<FileText className="w-3.5 h-3.5 text-brand" />}>
                        Berita Acara (BAP)
                      </Button>
                    </Link>
                  )}
                  <Link href={`/evaluasi/${row.unit.id}?tahun=${selectedYear}`}>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                      Nilai Lokus
                    </Button>
                  </Link>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
