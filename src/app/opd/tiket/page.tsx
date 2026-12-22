import { redirect } from 'next/navigation'
import { getCurrentUserAction } from '../../../actions/auth-actions'
import { getOpdTicketsAction } from '../../../actions/ticket-actions'
import { db } from '../../../services/db'
import { OpdTicketListClient } from './OpdTicketListClient'

export const metadata = {
  title: 'Tiket & Pengaduan Lokus - PEKPPP.ext',
  description: 'Tindak lanjut laporan masyarakat dan pengaduan layanan publik unit lokus.'
}

export const revalidate = 0

export default async function OpdTicketPage({
  searchParams
}: {
  searchParams: Promise<{ unitId?: string }>
}) {
  const user = await getCurrentUserAction()
  if (!user) {
    redirect('/login')
  }

  const resolvedSearch = await searchParams
  const requestedUnitId = resolvedSearch?.unitId?.trim() || undefined

  const userUnits =
    user.role === 'SUPER_ADMIN'
      ? []
      : await db.userUnit.findMany({
          where: { userId: user.id },
          select: { unitId: true }
        })
  const pairedUnitIds = userUnits.map((u) => u.unitId)

  const [ticketsRes, units] = await Promise.all([
    getOpdTicketsAction({ page: 1, limit: 15, unitId: requestedUnitId }),
    db.unit.findMany({
      where:
        user.role === 'SUPER_ADMIN'
          ? { isActive: true }
          : { isActive: true, id: { in: pairedUnitIds } },
      select: { id: true, name: true, code: true, category: { select: { name: true } } },
      orderBy: { name: 'asc' }
    })
  ])

  return (
    <OpdTicketListClient
      initialData={ticketsRes.items || []}
      initialPagination={ticketsRes.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 }}
      initialStats={ticketsRes.stats || { total: 0, open: 0, inProgress: 0, dispatched: 0, resolved: 0 }}
      units={units}
      currentUser={user}
    />
  )
}
