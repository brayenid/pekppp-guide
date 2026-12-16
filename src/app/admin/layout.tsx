import { db } from '../../services/db'
import { requireSuperAdmin } from '../../services/auth-guard'
import AdminSidebar from '../../components/admin/AdminSidebar'
import { DashboardHeader } from '../../components/layout/DashboardHeader'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireSuperAdmin()

  const periods = await db.evaluationPeriod.findMany({
    orderBy: { year: 'desc' }
  })

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#1433d6] dark:bg-[#0a0a0a]">
      {/* Kolom 1: Sidebar Desktop (100vh) & Drawer Mobile */}
      <AdminSidebar periods={periods} />

      {/* Kolom 2: Lane Kerja Terpadu (Header + Konten dalam 1 Kolom Vertikal) */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden bg-[#1433d6] dark:bg-[#0a0a0a]">
        <DashboardHeader role="admin" />
        <main className="flex-1 overflow-y-auto p-3.5 sm:p-6 lg:p-7 pb-[calc(7rem+env(safe-area-inset-bottom,0px))] sm:pb-[calc(8rem+env(safe-area-inset-bottom,0px))] lg:pb-7 bg-[#fafaf9] dark:bg-[#141414] min-w-0 rounded-t-2xl lg:rounded-tr-none lg:rounded-tl-[24px] border-t border-l border-white/15 dark:border-[#242424]">
          {children}
        </main>
      </div>
    </div>
  )
}
