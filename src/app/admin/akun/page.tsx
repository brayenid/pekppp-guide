import { db } from '../../../services/db'
import AkunClient from './AkunClient'
import { Metadata } from 'next'

export const revalidate = 0

export const metadata: Metadata = {
  title: 'Manajemen Akun - PEKPPP.ext'
}

export default async function AkunPage() {
  const [profiles, allUnits, periods] = await Promise.all([
    db.profile.findMany({
      include: {
        userUnits: { include: { unit: true } },
        evaluatorAssignments: {
          include: { unit: true },
          orderBy: [{ year: 'desc' }, { createdAt: 'asc' }]
        }
      },
      orderBy: { createdAt: 'desc' }
    }),
    db.unit.findMany({ orderBy: { name: 'asc' } }),
    db.evaluationPeriod.findMany({ orderBy: { year: 'desc' }, select: { year: true, isOpen: true } })
  ])

  const availableYears = periods.length > 0 ? periods.map((p) => p.year) : [new Date().getFullYear()]
  const defaultYear = periods.find((p) => p.isOpen)?.year || availableYears[0]

  return (
    <AkunClient
      initialProfiles={profiles as any}
      allUnits={allUnits}
      availableYears={availableYears}
      defaultYear={defaultYear}
    />
  )
}
