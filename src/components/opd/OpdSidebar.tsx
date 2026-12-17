// src/components/opd/OpdSidebar.tsx
'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useSearchParams, useRouter } from 'next/navigation'
import { useState, useEffect, useTransition } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowLeft,
  Menu,
  X,
  ChevronDown,
  Loader2
} from 'lucide-react'
import {
  BuildingDuotoneIcon,
  ArchiveDuotoneIcon,
  FolderNotchDuotoneIcon,
  TicketDuotoneIcon
} from '../ui/icons/SidebarIcons'
import { OpdYearSelect } from '../features/OpdYearSelect'
import { useSidebarCollapse } from '../../lib/use-sidebar-collapse'

export interface OpdSidebarProps {
  user: {
    id: string
    fullName: string
    email: string
    role: string
  }
  allBoundUnits: {
    id: string
    code: string | null
    name: string
    categoryName: string
  }[]
  availableYears: number[]
  defaultYear: number | null
  unitStatsMap?: Record<
    string,
    {
      evaluasiPercentage?: number
      filledMandatory?: number
      totalMandatory?: number
    }
  >
}

export function OpdSidebar({
  user,
  allBoundUnits,
  availableYears,
  defaultYear,
  unitStatsMap = {}
}: OpdSidebarProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [isPending, startTransition] = useTransition()
  const { isCollapsed } = useSidebarCollapse()
  const [hoveredTip, setHoveredTip] = useState<{ label: string; top: number; left: number } | null>(null)

  const showTip = (e: React.MouseEvent<HTMLElement>, label: string) => {
    if (!isCollapsed) return
    const rect = e.currentTarget.getBoundingClientRect()
    setHoveredTip({ label, top: rect.top + rect.height / 2, left: rect.right + 12 })
  }
  const hideTip = () => setHoveredTip(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Auto-close drawer on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Listen to toggle event from DashboardHeader
  useEffect(() => {
    const handleToggle = () => setMobileOpen((prev) => !prev)
    window.addEventListener('toggle-dashboard-drawer', handleToggle)
    return () => window.removeEventListener('toggle-dashboard-drawer', handleToggle)
  }, [])

  // Resolve active unit from URL searchParams
  const queryUnitId = searchParams.get('unitId')
  const selectedUnitId =
    queryUnitId && allBoundUnits.some((u) => u.id === queryUnitId)
      ? queryUnitId
      : allBoundUnits[0]?.id || ''

  // Resolve active year from URL searchParams
  const queryYear = searchParams.get('tahun')
    ? parseInt(searchParams.get('tahun')!, 10)
    : null
  const selectedYear =
    queryYear && availableYears.includes(queryYear)
      ? queryYear
      : defaultYear || availableYears[0] || null

  const activeUnit =
    allBoundUnits.find((u) => u.id === selectedUnitId) || allBoundUnits[0] || null

  const activeStats = unitStatsMap[selectedUnitId]

  const handleSelectUnit = (nextUnitId: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('unitId', nextUnitId)
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`)
      router.refresh()
    })
  }

  const handleSelectYear = (nextYear: number) => {
    const params = new URLSearchParams(searchParams.toString())
    if (nextYear === defaultYear) {
      params.delete('tahun')
    } else {
      params.set('tahun', String(nextYear))
    }
    const qs = params.toString()
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname)
      router.refresh()
    })
  }

  const getHrefWithParams = (targetPath: string) => {
    const params = new URLSearchParams(searchParams.toString())
    const qs = params.toString()
    return qs ? `${targetPath}?${qs}` : targetPath
  }

  const isEvaluasiActive = pathname === '/opd' || pathname === '/opd/evaluasi'
  const isMasterActive =
    pathname === '/opd/master-bukti' || pathname.startsWith('/opd/master-bukti')

  const NAV_ITEMS = [
    {
      id: 'evaluasi',
      href: '/opd',
      label: 'Evaluasi Tahunan',
      icon: BuildingDuotoneIcon,
      isActive: isEvaluasiActive,
      badge: (active: boolean) =>
        activeStats?.evaluasiPercentage !== undefined ? (
          <span
            title={`Progres Kuesioner Mandiri F01 (${activeUnit?.name || 'Lokus Aktif'} - Tahun ${selectedYear}): ${activeStats.evaluasiPercentage}%`}
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              active
                ? 'bg-white/20 text-white'
                : activeStats.evaluasiPercentage === 100
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-brand/10 text-brand'
            }`}>
            {activeStats.evaluasiPercentage}%
          </span>
        ) : null
    },
    {
      id: 'master-bukti',
      href: '/opd/master-bukti',
      label: 'Master Bukti Dukung',
      icon: ArchiveDuotoneIcon,
      isActive: isMasterActive,
      badge: (active: boolean) =>
        activeStats?.filledMandatory !== undefined ? (
          <span
            title={`Keterisian Dokumen Induk Tetap (${activeUnit?.name || 'Lokus Aktif'}): ${activeStats.filledMandatory} dari ${activeStats.totalMandatory || 29} Slot Bukti Terunggah`}
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              active ? 'bg-white/20 text-white' : 'bg-brand/10 text-brand'
            }`}>
            {activeStats.filledMandatory}/{activeStats.totalMandatory || 29}
          </span>
        ) : null
    },
    {
      id: 'contoh-berkas',
      href: '/opd/contoh-berkas',
      label: 'Format & Contoh Berkas',
      icon: FolderNotchDuotoneIcon,
      isActive: pathname.startsWith('/opd/contoh-berkas'),
      badge: () => null
    },
    {
      id: 'tiket',
      href: '/opd/tiket',
      label: 'Tiket & Pengaduan',
      icon: TicketDuotoneIcon,
      isActive: pathname.startsWith('/opd/tiket'),
      badge: () => null
    }
  ]

  const currentNav = NAV_ITEMS.find((n) => n.isActive) || NAV_ITEMS[0]
  const CurrentIcon = currentNav.icon

  const mobileDrawerContent = (
    <div
      className={`fixed inset-0 z-[100] lg:hidden transition-opacity duration-300 ${
        mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!mobileOpen}>
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-xs"
        onClick={() => setMobileOpen(false)}
      />

      <aside
        onClick={(e) => e.stopPropagation()}
        className={`absolute top-0 left-0 bottom-0 w-[80vw] max-w-[280px] bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between overflow-hidden transition-transform duration-300 ease-out pointer-events-auto ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
        {/* Drawer Header (Stay Pinned) */}
        <div className="h-14 px-4 flex items-center justify-between gap-3 shrink-0 border-b border-slate-200/80 dark:border-slate-800">
          <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
            <div className="w-7 h-7 flex items-center justify-center shrink-0">
              <Image
                src="/kubar.png"
                alt="Logo Kutai Barat"
                width={28}
                height={28}
                className="w-full h-full object-contain dark:grayscale dark:contrast-125 dark:brightness-110"
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-semibold text-sm tracking-tight text-slate-900 dark:text-slate-100">
                PEKPPP<span className="text-[#0d9488] dark:text-[#2dd4bf] font-medium">.ext</span>
              </span>
              <span className="text-[10px] font-medium tracking-wider text-slate-500 dark:text-slate-400">
                Kutai Barat
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu OPD"
            className="w-8 h-8 rounded-full bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800 flex items-center justify-center transition-colors cursor-pointer border border-slate-200 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          onClick={(e) => e.stopPropagation()}
          className="flex-1 overflow-y-auto min-h-0 p-2.5 space-y-3">
          {/* Lokus & Tahun Selector */}
          <div className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Lokus Pelayanan
                </span>
                {isPending && (
                  <Loader2 className="w-2.5 h-2.5 animate-spin text-[#0d9488] dark:text-[#2dd4bf]" />
                )}
              </div>
              {allBoundUnits.length > 1 ? (
                <div className="relative">
                  <select
                    value={selectedUnitId}
                    onChange={(e) => handleSelectUnit(e.target.value)}
                    disabled={isPending}
                    className="w-full px-3 py-2 pr-8 rounded-xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 text-xs font-semibold appearance-none focus:outline-none focus:ring-2 focus:ring-[#0d9488]/20 cursor-pointer disabled:opacity-60 disabled:cursor-wait">
                    {allBoundUnits.map((u) => (
                      <option key={u.id} value={u.id} className="text-ink bg-surface">
                        {u.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              ) : activeUnit ? (
                <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {activeUnit.name}
                </div>
              ) : null}
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Tahun Evaluasi
              </span>
              <OpdYearSelect
                years={availableYears}
                selectedYear={selectedYear}
                defaultYear={defaultYear}
                className="!bg-white dark:!bg-slate-900 !text-slate-800 dark:!text-slate-100 !border-slate-200 dark:!border-slate-800"
                onChangeYear={handleSelectYear}
              />
            </div>
          </div>

          {/* Navigasi Utama */}
          <div className="pt-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">
              Menu
            </span>
            <nav className="space-y-1.5">
              {NAV_ITEMS.map(({ id, href, label, icon: Icon, isActive, badge }) => (
                <Link
                  key={id}
                  href={getHrefWithParams(href)}
                  onClick={() => setMobileOpen(false)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#0d9488] shadow-xs border border-slate-200/80 dark:bg-slate-900 dark:text-[#2dd4bf] dark:border-slate-800'
                      : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-slate-100 border border-transparent'
                  }`}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0d9488] dark:text-[#2dd4bf]' : 'text-slate-500 dark:text-slate-400'}`}
                    />
                    <span className="truncate">{label}</span>
                  </div>
                  {badge(isActive)}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Back to Site */}
        <div className="p-3 shrink-0 border-t border-slate-200/80 dark:border-slate-800">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-xs text-slate-700 hover:text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800 font-medium transition-colors shadow-2xs">
            <ArrowLeft className="w-3.5 h-3.5 text-white dark:text-ink" />
            <span>Kembali ke Situs</span>
          </Link>
        </div>
      </aside>
    </div>
  )

  return (
    <>
      {/* â”€â”€ Mobile OPD Drawer Overlay & Aside (< lg) rendered via Portal â”€â”€ */}
      {mounted && typeof document !== 'undefined'
        ? createPortal(mobileDrawerContent, document.body)
        : mobileDrawerContent}

      {/* â”€â”€ Floating Tooltip Portal for Collapsed Sidebar â”€â”€ */}
      {mounted &&
        isCollapsed &&
        hoveredTip &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{ top: hoveredTip.top, left: hoveredTip.left }}
            className="fixed -translate-y-1/2 z-[120] px-2.5 py-1.5 rounded-lg bg-[#050505] text-white dark:bg-[#262626] dark:text-[#f5f5f5] text-xs font-medium shadow-lg whitespace-nowrap pointer-events-none border border-white/10">
            {hoveredTip.label}
          </div>,
          document.body
        )}

      {/* â”€â”€ Desktop Persistent Sidebar (â‰¥ lg) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <aside
        className={`hidden lg:flex h-screen shrink-0 bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex-col overflow-hidden z-20 transition-[width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isCollapsed ? 'w-[72px]' : 'w-64'
        }`}>
        {/* Top 56px Header: Website Title & Logo (Stay Pinned) */}
        <div
          className={`h-14 flex items-center shrink-0 ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}>
          <Link
            href="/"
            onMouseEnter={(e) => showTip(e, 'PEKPPP.ext - Portal OPD')}
            onMouseLeave={hideTip}
            className="flex items-center gap-2.5 group">
            <div className="w-7 h-7 flex items-center justify-center shrink-0">
              <Image
                src="/kubar.png"
                alt="Logo Kutai Barat"
                width={28}
                height={28}
                className="w-full h-full object-contain dark:grayscale dark:contrast-125 dark:brightness-110 group-hover:scale-105 transition-transform"
              />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col leading-tight">
                <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-slate-100">
                  PEKPPP<span className="text-[#0d9488] dark:text-[#2dd4bf] font-medium">.ext</span>
                </span>
                <span className="text-[10px] font-medium tracking-wider text-slate-500 dark:text-slate-400">
                  Kutai Barat
                </span>
              </div>
            )}
          </Link>
        </div>

        {/* Sidebar Content (Only Content & Menu Scrolls) */}
        <div className={`flex-1 overflow-y-auto min-h-0 space-y-3 ${isCollapsed ? 'p-2' : 'p-2.5'}`}>
          {/* Lokus & Tahun Selector (Hidden when collapsed) */}
          {!isCollapsed && (
            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                    Lokus Pelayanan
                  </span>
                  {isPending && (
                    <Loader2 className="w-2.5 h-2.5 animate-spin text-[#0d9488] dark:text-[#2dd4bf]" />
                  )}
                </div>
                {allBoundUnits.length > 1 ? (
                  <div className="relative">
                    <select
                      value={selectedUnitId}
                      onChange={(e) => handleSelectUnit(e.target.value)}
                      disabled={isPending}
                      aria-label="Pilih Lokus Pelayanan"
                      className="w-full px-2.5 py-1.5 pr-7 rounded-lg bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 appearance-none focus:outline-none focus:ring-2 focus:ring-[#0d9488]/20 cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-wait">
                      {allBoundUnits.map((u) => (
                        <option key={u.id} value={u.id} className="text-ink bg-surface">
                          {u.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                ) : activeUnit ? (
                  <div className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {activeUnit.name}
                  </div>
                ) : null}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Tahun Evaluasi
                </span>
                <OpdYearSelect
                  years={availableYears}
                  selectedYear={selectedYear}
                  defaultYear={defaultYear}
                  className="!bg-white hover:!bg-slate-50 dark:!bg-slate-900 dark:hover:!bg-slate-800 !border-slate-200 dark:!border-slate-800 !text-slate-800 dark:!text-slate-100"
                  onChangeYear={handleSelectYear}
                />
              </div>
            </div>
          )}

          {/* Nav Items */}
          <div className={isCollapsed ? 'pt-0' : 'pt-1.5'}>
            {!isCollapsed && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                Menu
              </span>
            )}
            <nav className="space-y-1.5">
              {NAV_ITEMS.map(({ id, href, label, icon: Icon, isActive, badge }) =>
                isCollapsed ? (
                  <Link
                    key={id}
                    href={getHrefWithParams(href)}
                    onMouseEnter={(e) => showTip(e, label)}
                    onMouseLeave={hideTip}
                    aria-label={label}
                    className={`mx-auto w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0d9488] shadow-xs border border-slate-200/80 dark:bg-slate-900 dark:text-[#2dd4bf] dark:border-slate-800'
                        : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
                    }`}>
                    <Icon className="w-4 h-4 shrink-0" />
                  </Link>
                ) : (
                  <Link
                    key={id}
                    href={getHrefWithParams(href)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0d9488] shadow-xs border border-slate-200/80 dark:bg-slate-900 dark:text-[#2dd4bf] dark:border-slate-800'
                        : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-slate-100 border border-transparent'
                    }`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0d9488] dark:text-[#2dd4bf]' : 'text-slate-500 dark:text-slate-400'}`}
                      />
                      <span className="truncate">{label}</span>
                    </div>
                    {badge(isActive)}
                  </Link>
                )
              )}
            </nav>
          </div>
        </div>

        {/* Back to Site */}
        <div className="p-3 shrink-0">
          <Link
            href="/"
            onMouseEnter={(e) => showTip(e, 'Kembali ke Situs Publik')}
            onMouseLeave={hideTip}
            aria-label="Kembali ke Situs"
            className={`flex items-center justify-center gap-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200/90 text-xs text-slate-700 hover:text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800 font-medium transition-all shadow-2xs ${
              isCollapsed ? 'w-10 h-10 mx-auto p-0' : 'px-3 py-2'
            }`}>
            <ArrowLeft className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0" />
            {!isCollapsed && <span>Kembali ke Situs</span>}
          </Link>
        </div>
      </aside>
    </>
  )
}
