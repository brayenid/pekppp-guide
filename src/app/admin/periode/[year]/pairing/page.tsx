// src/app/admin/periode/[year]/pairing/page.tsx
import { db } from '../../../../../services/db'
import { requireSuperAdmin } from '../../../../../services/auth-guard'
import { notFound } from 'next/navigation'
import { PairingPageClient } from './PairingPageClient'

export const revalidate = 0

export default async function PeriodPairingPage({
  params
}: {
  params: Promise<{ year: string }>
}) {
  await requireSuperAdmin()
  const resolved = await params
  const yearNum = Number(resolved.year)
  if (isNaN(yearNum)) notFound()

  const [period, boundEvaluations, allUnits] = await Promise.all([
    db.evaluationPeriod.findUnique({ where: { year: yearNum } }),
    db.evaluation.findMany({
      where: {
        year: yearNum,
        menpanEvaluationId: { not: null }
      },
      include: {
        unit: { include: { category: true } }
      },
      orderBy: { unit: { name: 'asc' } }
    }),
    db.unit.findMany({
      include: { category: true },
      orderBy: { name: 'asc' }
    })
  ])

  if (!period) notFound()

  return (
    <PairingPageClient
      year={yearNum}
      periodTitle={period.title || `Evaluasi PEKPPP Tahun ${yearNum}`}
      initialBound={boundEvaluations.map((ev) => ({
        evaluationId: ev.id,
        unitId: ev.unitId,
        unitName: ev.unit.name,
        categoryName: ev.unit.category?.name || '-',
        menpanEvaluationId: ev.menpanEvaluationId!,
        menpanEvaluationName: ev.menpanEvaluationName || '-',
        menpanFormSheetName: ev.menpanFormSheetName || '-',
        isPriority: ev.isPriority,
        syncedAt: ev.syncedAt ? ev.syncedAt.toISOString() : null
      }))}
      allUnits={allUnits.map((u) => ({
        id: u.id,
        name: u.name,
        categoryName: u.category?.name || '-'
      }))}
    />
  )
}
