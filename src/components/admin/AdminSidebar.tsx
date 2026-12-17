'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, X, ChevronDown } from 'lucide-react'
import { useSidebarCollapse } from '../../lib/use-sidebar-collapse'
import {
  CalendarBlankDuotoneIcon,
  BuildingDuotoneIcon,
  ArchiveDuotoneIcon,
  FilesDuotoneIcon,
  FolderNotchDuotoneIcon,
  GavelDuotoneIcon,
  UsersDuotoneIcon,
  SparkleDuotoneIcon,
  CodeBlockDuotoneIcon,
  BookBookmarkDuotoneIcon,
  NewspaperDuotoneIcon,
  BellDuotoneIcon,
  TicketDuotoneIcon
} from '../ui/icons/SidebarIcons'

export interface NavChildItem {
  href: string
  label: string
  description?: string
}

export interface NavItem {
  id: string
  label: string
  description?: string
  href?: string
  icon: React.ComponentType<{ className?: string }>
  children?: NavChildItem[]
}

const ADMIN_NAV_STRUCTURE: NavItem[] = [
  {
    id: 'periode',
    href: '/admin/periode',
    label: 'Tahun Penilaian PEKPPP',
    icon: CalendarBlankDuotoneIcon,
    description: 'Lokus & evaluasi PEKPPP'
  },
  {
    id: 'lokus',
    href: '/admin/lokus',
    label: 'Master Lokus',
    icon: BuildingDuotoneIcon,
    description: 'Daftar master unit kerja'
  },
  {
    id: 'bukti-dukung',
    label: 'Bukti Dukung & Berkas',
    icon: ArchiveDuotoneIcon,
    description: 'Manajemen berkas & panduan',
    children: [
      {
        href: '/admin/master-bukti',
        label: 'Master Bukti Dukung',
        description: 'Living document & versi berkas'
      },
      {
        href: '/admin/panduan-bukti',
        label: 'Master Panduan Bukti',
        description: 'Contoh berkas 6 Aspek'
      },
      {
        href: '/admin/media',
        label: 'Media & Pustaka Berkas',
        description: 'Katalog berkas & template format'
      },
      {
        href: '/admin/contoh-berkas',
        label: 'Katalog Contoh Berkas',
        description: 'Kurasi format template untuk lokus'
      },
      {
        href: '/admin/pengaturan-bukti',
        label: 'Aturan Bukti Dukung',
        description: 'Format, kuota & ukuran 6 Aspek'
      }
    ]
  },
  {
    id: 'artikel',
    href: '/admin/artikel',
    label: 'Artikel & Kabar',
    icon: NewspaperDuotoneIcon,
    description: 'Publikasi berita & panduan SEO'
  },
  {
    id: 'tiket',
    href: '/admin/tiket',
    label: 'Tiket & Pengaduan',
    icon: TicketDuotoneIcon,
    description: 'Helpdesk & telaah laporan'
  },
  {
    id: 'notifikasi',
    href: '/admin/notifikasi',
    label: 'Broadcast Notifikasi PWA',
    icon: BellDuotoneIcon,
    description: 'Web Push & broadcast sistem'
  },
  {
    id: 'akun',
    href: '/admin/akun',
    label: 'Manajemen Akun',
    icon: UsersDuotoneIcon,
    description: 'Super Admin & OPD'
  },
  {
    id: 'integrasi-ai-api',
    label: 'Integrasi & Sistem',
    icon: CodeBlockDuotoneIcon,
    description: 'AI, API & dokumentasi sistem',
    children: [
      {
        href: '/admin/pengaturan-ai',
        label: 'Pengaturan & Konteks AI',
        description: 'Model, biaya & 6 Aspek Utama'
      },
      {
        href: '/admin/pengaturan-api',
        label: 'Pengaturan API',
        description: 'Integrasi API MenPAN-RB'
      },
      {
        href: '/admin/log-aktivitas',
        label: 'Log Aktivitas & Audit',
        description: 'Audit trail & retensi riwayat aksi'
      },
      {
        href: '/admin/dokumentasi',
        label: 'Dokumentasi & Spec API',
        description: 'Fitur & skema JSON MenPAN-RB'
      }
    ]
  }
]

export interface PeriodItem {
  id: string
  year: number
  title?: string | null
  status?: string
  isOpen?: boolean
}

interface AdminSidebarProps {
  periods?: PeriodItem[]
  selectedYear?: number | null
}

export function AdminSidebar({
  periods = [],
  selectedYear = null
}: AdminSidebarProps) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const { isCollapsed, setCollapsed } = useSidebarCollapse()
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

  // Otomatis buka group jika salah satu sub-itemnya aktif
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => {
    const initialState: Record<string, boolean> = {
      'bukti-dukung': true,
      'integrasi-ai-api': false
    }
    // Cek apakah halaman sekarang ada di dalam salah satu children
    ADMIN_NAV_STRUCTURE.forEach((item) => {
      if (item.children) {
        const hasActiveChild = item.children.some(
          (c) => pathname === c.href || pathname.startsWith(c.href + '/')
        )
        if (hasActiveChild) {
          initialState[item.id] = true
        }
      }
    })
    return initialState
  })

  // Sinkronkan expanded state ketika pathname berpindah rute
  useEffect(() => {
    ADMIN_NAV_STRUCTURE.forEach((item) => {
      if (item.children) {
        const hasActiveChild = item.children.some(
          (c) => pathname === c.href || pathname.startsWith(c.href + '/')
        )
        if (hasActiveChild) {
          setExpandedGroups((prev) => ({ ...prev, [item.id]: true }))
        }
      }
    })
  }, [pathname])

  // Listen to toggle event from DashboardHeader
  useEffect(() => {
    const handleToggle = () => setMobileOpen((prev) => !prev)
    window.addEventListener('toggle-dashboard-drawer', handleToggle)
    return () => window.removeEventListener('toggle-dashboard-drawer', handleToggle)
  }, [])

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId]
    }))
  }

  // Komponen render item navigasi (dipakai di mobile & desktop)
  const renderNavItems = (isMobile = false) => {
    return (
      <div className="space-y-1.5">
        {ADMIN_NAV_STRUCTURE.map((item) => {
          const Icon = item.icon
          const hasChildren = item.children && item.children.length > 0

          if (!hasChildren && item.href) {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')

            if (!isMobile && isCollapsed) {
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onMouseEnter={(e) => showTip(e, item.label)}
                  onMouseLeave={hideTip}
                  aria-label={item.label}
                  className={`mx-auto w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 ${
                    isActive
                      ? 'bg-white text-[#0d9488] shadow-xs border border-slate-200/80 dark:bg-slate-900 dark:text-[#2dd4bf] dark:border-slate-800'
                      : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
                  }`}>
                  <Icon className="w-4 h-4" />
                </Link>
              )
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => isMobile && setMobileOpen(false)}
                className={`flex items-start gap-2.5 px-3 py-2 rounded-xl transition-all duration-200 group ${
                  isActive
                    ? 'bg-white text-[#0d9488] font-semibold shadow-xs border border-slate-200/80 dark:bg-slate-900 dark:text-[#2dd4bf] dark:border-slate-800'
                    : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-slate-100 border border-transparent'
                }`}>
                <div
                  className={`p-1.5 rounded-lg transition-colors shrink-0 mt-0.5 ${
                    isActive
                      ? 'bg-[#e6f7f5] text-[#0d9488] dark:bg-[#0f2422] dark:text-[#2dd4bf]'
                      : 'bg-slate-200/70 text-slate-600 group-hover:text-slate-900 group-hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:group-hover:text-slate-100'
                  }`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-xs leading-tight ${
                      isActive
                        ? 'font-semibold text-[#0d9488] dark:text-[#2dd4bf]'
                        : 'font-medium text-slate-800 group-hover:text-slate-950 dark:text-slate-200 dark:group-hover:text-white'
                    }`}>
                    {item.label}
                  </div>
                  {item.description && (
                    <div
                      className={`text-[10px] leading-tight mt-0.5 line-clamp-1 ${
                        isActive
                          ? 'text-slate-500 dark:text-slate-400'
                          : 'text-slate-500 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-400'
                      }`}>
                      {item.description}
                    </div>
                  )}
                </div>
              </Link>
            )
          }

          // Collapsible Parent with Children
          const isExpanded = !!expandedGroups[item.id]
          const isAnyChildActive =
            item.children?.some(
              (c) => pathname === c.href || pathname.startsWith(c.href + '/')
            ) ?? false

          if (!isMobile && isCollapsed) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCollapsed(false)
                  setExpandedGroups((prev) => ({ ...prev, [item.id]: true }))
                  hideTip()
                }}
                onMouseEnter={(e) => showTip(e, item.label)}
                onMouseLeave={hideTip}
                aria-label={item.label}
                className={`mx-auto w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
                  isAnyChildActive
                    ? 'bg-white text-[#0d9488] shadow-xs border border-slate-200/80 dark:bg-slate-900 dark:text-[#2dd4bf] dark:border-slate-800'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
                }`}>
                <Icon className="w-4 h-4" />
              </button>
            )
          }

          return (
            <div key={item.id} className="space-y-1">
              {/* Header Group Trigger */}
              <button
                type="button"
                onClick={() => toggleGroup(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl transition-all duration-200 text-left select-none cursor-pointer group ${
                  isAnyChildActive
                    ? 'bg-slate-200/80 text-slate-900 font-semibold dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-slate-100'
                }`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                      isAnyChildActive
                        ? 'bg-[#e6f7f5] text-[#0d9488] dark:bg-[#0f2422] dark:text-[#2dd4bf]'
                        : 'bg-slate-200/70 text-slate-600 group-hover:text-slate-900 dark:bg-slate-900 dark:text-slate-400'
                    }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold leading-tight text-slate-800 dark:text-slate-200 truncate">
                      {item.label}
                    </div>
                    {item.description && (
                      <div className="text-[10px] text-slate-500 dark:text-slate-500 line-clamp-1">
                        {item.description}
                      </div>
                    )}
                  </div>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 text-slate-500 ${
                    isExpanded ? 'rotate-180 text-slate-800 dark:text-slate-200' : ''
                  }`}
                />
              </button>

              {/* Children Submenu with connecting tree-line */}
              {isExpanded && item.children && (
                <div className="relative pl-5 ml-4 mt-0.5 space-y-1">
                  {item.children.map((child, idx) => {
                    const isFirst = idx === 0
                    const isLast = idx === (item.children?.length ?? 0) - 1
                    const isChildActive =
                      pathname === child.href || pathname.startsWith(child.href + '/')

                    return (
                      <div key={child.href} className="relative">
                        {isLast ? (
                          <div
                            aria-hidden="true"
                            className="absolute -left-3.5 -top-1 h-[calc(50%+4px)] w-3 rounded-bl-lg border-b border-l border-slate-300 dark:border-slate-700 pointer-events-none"
                          />
                        ) : (
                          <>
                            <div
                              aria-hidden="true"
                              className={`absolute -left-3.5 bottom-0 w-px bg-slate-300 dark:bg-slate-700 pointer-events-none ${
                                isFirst ? 'top-0' : '-top-1'
                              }`}
                            />
                            <div
                              aria-hidden="true"
                              className={`absolute -left-3.5 top-1/2 -translate-y-1/2 w-2.5 h-px transition-colors ${
                                isChildActive
                                  ? 'bg-[#0d9488] dark:bg-[#2dd4bf]'
                                  : 'bg-slate-300 dark:bg-slate-700'
                              }`}
                            />
                          </>
                        )}

                        <Link
                          href={child.href}
                          onClick={() => isMobile && setMobileOpen(false)}
                          className={`relative flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs transition-all duration-150 group ${
                            isChildActive
                              ? 'bg-white text-[#0d9488] font-semibold shadow-2xs border border-slate-200/80 dark:bg-slate-900 dark:text-[#2dd4bf] dark:border-slate-800'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-900'
                          }`}>
                          <span className="truncate leading-snug">{child.label}</span>
                        </Link>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    )
  }

  const mobileDrawerContent = (
    <div
      className={`fixed inset-0 z-[100] lg:hidden transition-opacity duration-300 ${
        mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!mobileOpen}>
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-xs"
        onClick={() => setMobileOpen(false)}
      />

      {/* Drawer Panel from Left */}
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
            aria-label="Tutup menu admin"
            className="w-8 h-8 rounded-full bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800 flex items-center justify-center transition-colors cursor-pointer border border-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav Items (Only Menu Scrolls) */}
        <nav
          onClick={(e) => e.stopPropagation()}
          className="flex-1 overflow-y-auto min-h-0 p-2.5">
          {renderNavItems(true)}
        </nav>

        {/* Back to Site (Stay Pinned) */}
        <div className="p-3 shrink-0 border-t border-slate-200/80 dark:border-slate-800">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-xs text-slate-700 hover:text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800 font-medium transition-all min-h-[40px] shadow-2xs">
            <ArrowLeft className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
            <span>Kembali ke Situs Publik</span>
          </Link>
        </div>
      </aside>
    </div>
  )

  return (
    <>
      {/* â”€â”€ Mobile Drawer (â‰¤ md) rendered via Portal to prevent stacking context leaks â”€â”€ */}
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
        className={`hidden lg:flex h-screen shrink-0 bg-slate-100 dark:bg-slate-950 flex-col overflow-hidden z-20 transition-[width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isCollapsed ? 'w-[72px]' : 'w-64'
        }`}>
        {/* Top 56px Header: Website Title & Logo (Stay Pinned) */}
        <div
          className={`h-14 flex items-center shrink-0 ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}>
          <Link
            href="/"
            onMouseEnter={(e) => showTip(e, 'PEKPPP.ext - Kutai Barat')}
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

        {/* Nav Items (Only Menu Scrolls) */}
        <nav className={`flex-1 overflow-y-auto min-h-0 ${isCollapsed ? 'p-2' : 'p-2.5'}`}>
          {renderNavItems(false)}
        </nav>

        {/* Back to Site (Stay Pinned) */}
        <div className="p-3 shrink-0">
          <Link
            href="/"
            onMouseEnter={(e) => showTip(e, 'Kembali ke Situs Publik')}
            onMouseLeave={hideTip}
            aria-label="Kembali ke Situs"
            className={`flex items-center justify-center gap-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200/90 text-xs text-slate-700 hover:text-slate-900 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800 transition-all font-medium shadow-2xs ${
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

export default AdminSidebar

