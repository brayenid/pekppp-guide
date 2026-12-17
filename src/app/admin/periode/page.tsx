import { db } from '../../../services/db'
import { requireSuperAdmin } from '../../../services/auth-guard'
import PeriodeClient from './PeriodeClient'
import { Metadata } from 'next'

export const revalidate = 0

export const metadata: Metadata = {
  title: 'Tahun Penilaian PEKPPP - PEKPPP.ext'
}

const PAGE_SIZE = 6

export default async function PeriodePage({
  searchParams
}: {
  searchParams?: Promise<{ page?: string }>
}) {
  await requireSuperAdmin()

  const resolvedParams = searchParams ? await searchParams : {}
  const rawPage = Number(resolvedParams?.page) || 1

  const [totalCount, allUnits] = await Promise.all([
    db.evaluationPeriod.count(),
    db.unit.findMany({
      include: { category: true },
      orderBy: { name: 'asc' }
    })
  ])

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const currentPage = Math.min(Math.max(1, rawPage), totalPages)

  // DB-level pagination (skip & take)
  const periods = await db.evaluationPeriod.findMany({
    orderBy: { year: 'desc' },
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE
  })

  const periodYears = periods.map((p) => p.year)

  // Ambil evaluasi hanya untuk tahun yang tampil di halaman aktif
  const pageEvals =
    periodYears.length > 0
      ? await db.evaluation.findMany({
          where: { year: { in: periodYears } },
          select: { year: true, isFinished: true, finalIppScore: true }
        })
      : []

  const evalsByYear = new Map<number, typeof pageEvals>()
  for (const e of pageEvals) {
    const list = evalsByYear.get(e.year) || []
    list.push(e)
    evalsByYear.set(e.year, list)
  }

  const yearStats: Record<
    number,
    { lokusCount: number; finishedCount: number; avgIpp: number }
  > = {}

  for (const p of periods) {
    const evals = evalsByYear.get(p.year) || []
    const lokusCount = evals.length
    const finishedCount = evals.filter((e) => e.isFinished).length
    const rated = evals.filter((e) => e.finalIppScore > 0)
    const avgIpp =
      rated.length > 0
        ? rated.reduce((acc, e) => acc + e.finalIppScore, 0) / rated.length
        : 0

    yearStats[p.year] = {
      lokusCount,
      finishedCount,
      avgIpp
    }
  }

  return (
    <PeriodeClient
      initialPeriods={periods}
      yearStats={yearStats}
      allUnits={allUnits}
      currentPage={currentPage}
      totalPages={totalPages}
      totalCount={totalCount}
      pageSize={PAGE_SIZE}
    />
  )
}
