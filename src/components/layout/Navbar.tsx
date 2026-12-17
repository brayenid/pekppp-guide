'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { getCurrentUserAction, logoutAction, UserSession } from '../../actions/auth-actions'
import { useState, useEffect, useRef } from 'react'
import {
  LogIn,
  Check,
  AlertCircle,
  Menu,
  X,
  Home,
  Workflow,
  BarChart3,
  BookOpen,
  FileText,
  LayoutDashboard,
  LogOut,
  Sun,
  Moon,
  Monitor,
  FolderOpen,
  Newspaper,
  MessageSquare,
  ChevronDown
} from 'lucide-react'
import { NotificationBell } from './NotificationBell'
import { UserNavDropdown } from './UserNavDropdown'

interface MegaNavItem {
  href: string
  label: string
  description: string
  icon: React.ComponentType<{ className?: string }>
}

const EVALUASI_ITEMS: MegaNavItem[] = [
  {
    href: '/hasil',
    label: 'Hasil Evaluasi (IPP)',
    description: 'Peringkat skor indeks & predikat mutu seluruh lokus.',
    icon: BarChart3
  },
  {
    href: '/alur-proses',
    label: 'Alur Proses',
    description: '5 tahapan dari F-01 hingga penetapan akhir MenPAN-RB.',
    icon: Workflow
  }
]

const PUSTAKA_ITEMS: MegaNavItem[] = [
  {
    href: '/wiki',
    label: 'Wiki Indikator',
    description: 'Kamus 6 aspek & 31 pertanyaan berbobot.',
    icon: BookOpen
  },
  {
    href: '/contoh-berkas',
    label: 'Contoh Berkas',
    description: 'Template dokumen baku, SK, & regulasi.',
    icon: FolderOpen
  },
  {
    href: '/panduan',
    label: 'Panduan Teknis',
    description: 'Standar bukti dukung & Living Document.',
    icon: FileText
  },
  {
    href: '/kabar',
    label: 'Kabar & Artikel',
    description: 'Warta evaluasi & inovasi perangkat daerah.',
    icon: Newspaper
  }
]

const MOBILE_NAV_SECTIONS = [
  {
    label: 'Utama',
    items: [
      { href: '/', label: 'Beranda', icon: Home },
      { href: '/lapor', label: 'Lapor & Bantuan', icon: MessageSquare }
    ]
  },
  {
    label: 'Evaluasi',
    items: EVALUASI_ITEMS
  },
  {
    label: 'Pustaka',
    items: PUSTAKA_ITEMS
  }
]

export function Navbar() {
  const pathname = usePathname()
  const [user, setUser] = useState<UserSession | null>(null)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [themeMode, setThemeMode] = useState<'system' | 'dark' | 'light'>('system')
  const [openMenu, setOpenMenu] = useState<'evaluasi' | 'pustaka' | null>(null)
  const megaMenuRef = useRef<HTMLDivElement>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleMenuEnter = (menu: 'evaluasi' | 'pustaka') => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    setOpenMenu(menu)
  }

  const handleMenuLeave = () => {
    closeTimerRef.current = setTimeout(() => setOpenMenu(null), 130)
  }

  // Close mega menu on click outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (megaMenuRef.current && !megaMenuRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const isLoginPage = pathname === '/login'
  useEffect(() => {
    if (!isLoginPage) {
      getCurrentUserAction().then(setUser)
    }
  }, [isLoginPage])

  // Close mobile drawer & mega menu on route change
  useEffect(() => {
    setMobileDrawerOpen(false)
    setOpenMenu(null)
  }, [pathname])

  // Sync theme mode for mobile drawer
  useEffect(() => {
    try {
      const stored = (localStorage.getItem('pekppp-theme') as 'system' | 'dark' | 'light') || 'system'
      setThemeMode(stored)
    } catch {}
  }, [mobileDrawerOpen])

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (mobileDrawerOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileDrawerOpen])

  // Close drawer & mega menu on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false)
        setOpenMenu(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const applyTheme = (mode: 'system' | 'dark' | 'light') => {
    setThemeMode(mode)
    try {
      localStorage.setItem('pekppp-theme', mode)
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      const isDark = mode === 'dark' || (mode === 'system' && systemDark)
      if (isDark) {
        document.documentElement.classList.add('dark')
      } else {
        document.documentElement.classList.remove('dark')
      }
    } catch {}
  }

  const handleLogout = async () => {
    try {
      await logoutAction()
      window.location.href = '/login'
    } catch {
      window.location.href = '/login'
    }
  }

  const isAdmin = pathname.startsWith('/admin')
  const isOpd = pathname.startsWith('/opd')
  const isEvaluation = pathname.startsWith('/evaluasi')
  const dashboardHref = user?.role === 'SUPER_ADMIN' ? '/admin' : '/opd'
  // Apply the crisp SumoPod morphing look across all public pages (excluding /evaluasi)
  const isHome = !isEvaluation

  const [isScrolled, setIsScrolled] = useState(false)

  // Track scroll position to transition from transparent (hero) to frosted brand glass
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  // Dynamic navbar styling:
  // - Homepage (/): Choreographed morphing navbar:
  //   - Scrolling down: detaches & narrows into a floating pill smoothly.
  //   - Returning to top: widens first (0ms delay), then glides up to stick to the top edge & flattens (220ms delay).
  // - Sub-pages (/alur-proses, /hasil, etc.): solid fixed brand navbar.
  const navOuterClasses = isHome
    ? `fixed top-0 left-0 right-0 z-50 w-full pointer-events-none transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isScrolled ? 'pt-2.5 px-3 sm:px-6 delay-0' : 'pt-0 px-0 delay-[220ms]'
      }`
    : 'fixed top-0 left-0 right-0 z-50 w-full bg-[#0d9488] dark:bg-slate-950/95 backdrop-blur-md border-b border-white/15 dark:border-slate-800 shadow-sm text-white transition-all duration-300'

  const navShellClasses = isHome
    ? `mx-auto w-full pointer-events-auto backdrop-blur-md text-[#050505] dark:text-[#f5f5f5] ${
        isScrolled
          ? 'max-w-[1160px] rounded-full bg-white/95 dark:bg-[#111111]/95 border border-[#e4e4e4] dark:border-[#303030] shadow-[0_10px_30px_rgba(17,24,39,0.08)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.45)]'
          : 'max-w-[1920px] rounded-none bg-white/90 dark:bg-[#0a0a0a]/90 border-b border-x-0 border-t-0 border-[#e6f7f5] dark:border-[#242424] shadow-none'
      }`
    : 'w-full'

  const navShellStyle = isHome
    ? {
        transition: isScrolled
          ? 'max-width 420ms cubic-bezier(0.22,1,0.36,1) 0ms, border-radius 350ms cubic-bezier(0.22,1,0.36,1) 0ms, background-color 300ms ease 0ms, border-color 300ms ease 0ms, box-shadow 350ms ease 0ms'
          : 'max-width 320ms cubic-bezier(0.22,1,0.36,1) 0ms, border-radius 280ms cubic-bezier(0.22,1,0.36,1) 220ms, background-color 280ms ease 220ms, border-color 280ms ease 220ms, box-shadow 280ms ease 220ms'
      }
    : undefined

  const navInnerClasses = isHome
    ? `w-full max-w-[1280px] mx-auto flex items-center justify-between gap-2 transition-[height,padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isScrolled ? 'h-14 px-4 sm:px-5 delay-0' : 'h-16 px-5 sm:px-8 2xl:px-0 delay-[220ms]'
      }`
    : 'w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2'

  return (
    <>
      <nav className={navOuterClasses}>
        <div className={navShellClasses} style={navShellStyle}>
          <div className={navInnerClasses}>
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group py-0.5 min-w-0 shrink-0">
            <div className="w-8 h-8 flex items-center justify-center shrink-0">
              <Image
                src="/kubar.png"
                alt="Logo Kutai Barat"
                width={32}
                height={32}
                className="w-full h-full object-contain dark:grayscale dark:contrast-125 dark:brightness-110 group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="flex flex-col leading-tight min-w-0">
              <span
                className={`font-semibold text-sm sm:text-base tracking-tight ${
                  isHome ? 'text-[#050505] dark:text-[#f5f5f5]' : 'text-white dark:text-ink'
                }`}>
                PEKPPP.ext
              </span>
              <span
                className={`text-[10px] sm:text-[11px] font-medium tracking-wider ${
                  isHome ? 'text-[#646464] dark:text-[#a3a3a3]' : 'text-white/80 dark:text-ink-muted'
                }`}>
                Kutai Barat
              </span>
            </div>
          </Link>

          {/* Center Section: Compact 4-Item Nav + Mega Menu */}
          {!isEvaluation && (
            <div
              ref={megaMenuRef}
              className="hidden lg:flex items-center gap-1 relative">
              {/* 1. Beranda */}
              <Link
                href="/"
                className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap ${
                  pathname === '/'
                    ? 'bg-[#e6f7f5] text-[#0d9488] dark:bg-[#262626] dark:text-[#f5f5f5] font-medium'
                    : 'text-[#505050] hover:text-[#050505] hover:bg-[#fafaf9] dark:text-[#c4c4c4] dark:hover:text-[#f5f5f5] dark:hover:bg-[#1c1c1c] font-normal'
                }`}>
                Beranda
              </Link>

              {/* 2. Evaluasi Mega Menu */}
              <div
                className="relative"
                onMouseEnter={() => handleMenuEnter('evaluasi')}
                onMouseLeave={handleMenuLeave}>
                <button
                  type="button"
                  onClick={() => setOpenMenu((prev) => (prev === 'evaluasi' ? null : 'evaluasi'))}
                  aria-expanded={openMenu === 'evaluasi'}
                  className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                    EVALUASI_ITEMS.some((i) => pathname === i.href || pathname.startsWith(i.href + '/')) || openMenu === 'evaluasi'
                      ? 'bg-[#e6f7f5] text-[#0d9488] dark:bg-[#262626] dark:text-[#f5f5f5] font-medium'
                      : 'text-[#505050] hover:text-[#050505] hover:bg-[#fafaf9] dark:text-[#c4c4c4] dark:hover:text-[#f5f5f5] dark:hover:bg-[#1c1c1c] font-normal'
                  }`}>
                  <span>Evaluasi</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      openMenu === 'evaluasi' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {openMenu === 'evaluasi' && (
                  <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2.5 z-50">
                    <div className="w-[330px] rounded-2xl bg-white dark:bg-[#161616] border border-[#e4e4e4] dark:border-[#303030] shadow-[0_16px_40px_rgba(17,24,39,0.1)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.5)] p-2 space-y-1">
                      {EVALUASI_ITEMS.map((item) => {
                        const Icon = item.icon
                        const active = pathname === item.href || pathname.startsWith(item.href + '/')
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setOpenMenu(null)}
                            className={`flex items-start gap-3 p-2.5 rounded-xl transition-colors group ${
                              active
                                ? 'bg-[#f0fdfa] dark:bg-[#0f2422]'
                                : 'hover:bg-[#fafaf9] dark:hover:bg-[#1f1f1f]'
                            }`}>
                            <div className="w-8 h-8 rounded-lg bg-[#e6f7f5] dark:bg-[#0f2926] text-[#0d9488] dark:text-[#2dd4bf] flex items-center justify-center shrink-0 mt-0.5">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#050505] dark:text-[#f5f5f5] group-hover:text-[#0d9488] dark:group-hover:text-[#2dd4bf] transition-colors">
                                {item.label}
                              </div>
                              <p className="text-[11px] text-[#646464] dark:text-[#a3a3a3] leading-snug mt-0.5">
                                {item.description}
                              </p>
                            </div>
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Pustaka Mega Menu */}
              <div
                className="relative"
                onMouseEnter={() => handleMenuEnter('pustaka')}
                onMouseLeave={handleMenuLeave}>
                <button
                  type="button"
                  onClick={() => setOpenMenu((prev) => (prev === 'pustaka' ? null : 'pustaka'))}
                  aria-expanded={openMenu === 'pustaka'}
                  className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                    PUSTAKA_ITEMS.some((i) => pathname === i.href || pathname.startsWith(i.href + '/')) || openMenu === 'pustaka'
                      ? 'bg-[#e6f7f5] text-[#0d9488] dark:bg-[#262626] dark:text-[#f5f5f5] font-medium'
                      : 'text-[#505050] hover:text-[#050505] hover:bg-[#fafaf9] dark:text-[#c4c4c4] dark:hover:text-[#f5f5f5] dark:hover:bg-[#1c1c1c] font-normal'
                  }`}>
                  <span>Pustaka</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      openMenu === 'pustaka' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {openMenu === 'pustaka' && (
                  <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2.5 z-50">
                    <div className="w-[480px] rounded-2xl bg-white dark:bg-[#161616] border border-[#e4e4e4] dark:border-[#303030] shadow-[0_16px_40px_rgba(17,24,39,0.1)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.5)] p-2.5 grid grid-cols-2 gap-1.5">
                      {PUSTAKA_ITEMS.map((item) => {
                        const Icon = item.icon
                        const active = pathname === item.href || pathname.startsWith(item.href + '/')
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setOpenMenu(null)}
                            className={`flex items-start gap-2.5 p-2.5 rounded-xl transition-colors group ${
                              active
                                ? 'bg-[#f0fdfa] dark:bg-[#0f2422]'
                                : 'hover:bg-[#fafaf9] dark:hover:bg-[#1f1f1f]'
                            }`}>
                            <div className="w-8 h-8 rounded-lg bg-[#e6f7f5] dark:bg-[#0f2926] text-[#0d9488] dark:text-[#2dd4bf] flex items-center justify-center shrink-0 mt-0.5">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#050505] dark:text-[#f5f5f5] group-hover:text-[#0d9488] dark:group-hover:text-[#2dd4bf] transition-colors">
                                {item.label}
                              </div>
                              <p className="text-[11px] text-[#646464] dark:text-[#a3a3a3] leading-snug mt-0.5">
                                {item.description}
                              </p>
                            </div>
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Lapor & Bantuan */}
              <Link
                href="/lapor"
                className={`px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap ${
                  pathname === '/lapor' || pathname.startsWith('/lapor/')
                    ? 'bg-[#e6f7f5] text-[#0d9488] dark:bg-[#262626] dark:text-[#f5f5f5] font-medium'
                    : 'text-[#505050] hover:text-[#050505] hover:bg-[#fafaf9] dark:text-[#c4c4c4] dark:hover:text-[#f5f5f5] dark:hover:bg-[#1c1c1c] font-normal'
                }`}>
                Lapor &amp; Bantuan
              </Link>
            </div>
          )}

          {/* Right Section: Notification Bell + Profile (Desktop) + Hamburger (Mobile) */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {isEvaluation && <EvaluationNavbarStatus variant="navbar" className="flex" />}
            {user && <NotificationBell variant={isHome ? 'public' : 'default'} />}

            {/* Desktop User Dropdown */}
            <div className="hidden lg:block">
              {user ? (
                <UserNavDropdown user={user} variant={isHome ? 'public' : 'default'} />
              ) : (
                <Link
                  href="/login"
                  className={
                    isHome
                      ? 'inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-medium transition-all active:scale-95 cursor-pointer'
                      : 'inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white hover:bg-white/90 text-brand dark:bg-brand dark:hover:bg-brand-hover dark:text-white text-xs font-semibold transition-all shadow-sm cursor-pointer'
                  }>
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Masuk</span>
                </Link>
              )}
            </div>

            {/* Mobile Hamburger Toggle Button (unified 36x36px matching Bell) */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className={
                isHome
                  ? 'lg:hidden w-9 h-9 rounded-full bg-[#fafaf9] hover:bg-[#f0f0ef] border border-[#e4e4e4] text-[#050505] dark:bg-[#1c1c1c] dark:hover:bg-[#262626] dark:border-[#303030] dark:text-[#f5f5f5] flex items-center justify-center transition-all cursor-pointer shrink-0'
                  : 'lg:hidden w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white dark:bg-surface-elevated dark:hover:bg-surface-subtle dark:border-stroke dark:text-ink flex items-center justify-center transition-all cursor-pointer shadow-sm shrink-0'
              }>
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>
        </div>
      </nav>

      {/* Mobile Slide Drawer Overlay & Aside Sheet */}
      <div
        className={`fixed inset-0 z-[100] lg:hidden transition-opacity duration-300 ${
          mobileDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileDrawerOpen}>
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-black/60"
          onClick={() => setMobileDrawerOpen(false)}
        />

        {/* Drawer Panel */}
        <aside
          className={`absolute top-0 right-0 bottom-0 w-[85vw] max-w-[340px] shadow-2xl flex flex-col justify-between overflow-y-auto transition-transform duration-300 ease-out ${
            isHome
              ? 'bg-white dark:bg-[#0a0a0a] border-l border-[#e4e4e4] dark:border-[#303030]'
              : 'bg-canvas border-l border-stroke'
          } ${mobileDrawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          {/* Drawer Header */}
          <div
            className={`p-4 sm:p-5 border-b flex items-center justify-between gap-3 ${
              isHome
                ? 'bg-white dark:bg-[#0a0a0a] border-[#e4e4e4] dark:border-[#242424]'
                : 'bg-surface border-stroke'
            }`}>
            <Link
              href="/"
              onClick={() => setMobileDrawerOpen(false)}
              className="flex items-center gap-2.5">
              <div className="w-8 h-8 flex items-center justify-center shrink-0">
                <Image
                  src="/kubar.png"
                  alt="Logo Kutai Barat"
                  width={28}
                  height={28}
                  className="w-full h-full object-contain dark:grayscale dark:contrast-125"
                />
              </div>
              <div className="flex flex-col leading-tight">
                <span
                  className={`font-semibold text-sm tracking-tight ${
                    isHome ? 'text-[#050505] dark:text-[#f5f5f5]' : 'text-ink'
                  }`}>
                  PEKPPP.ext
                </span>
                <span
                  className={`text-[10px] font-medium tracking-wider ${
                    isHome ? 'text-[#646464] dark:text-[#a3a3a3]' : 'text-ink-muted'
                  }`}>
                  Kutai Barat
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Tutup menu navigasi"
              className={`min-w-[40px] min-h-[40px] w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer border ${
                isHome
                  ? 'bg-[#fafaf9] hover:bg-[#f0f0ef] border-[#e4e4e4] text-[#050505] dark:bg-[#1c1c1c] dark:hover:bg-[#262626] dark:border-[#303030] dark:text-[#f5f5f5]'
                  : 'bg-surface-subtle hover:bg-stroke/30 text-ink border-stroke/50'
              }`}>
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Drawer Body Content */}
          <div className="p-4 space-y-5 flex-1 overflow-y-auto">
            {/* Context Capsule for Logged-In Roles */}
            {user && (
              <div
                className={`p-3.5 space-y-1 ${
                  isHome
                    ? 'rounded-[15px] bg-[#fafaf9] dark:bg-[#141414] border border-[#e4e4e4] dark:border-[#303030]'
                    : 'rounded-xl bg-surface border border-stroke/60'
                }`}>
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-semibold truncate ${isHome ? 'text-[#050505] dark:text-[#f5f5f5]' : 'text-ink'}`}>
                    {user.fullName}
                  </span>
                  <span
                    className={`text-[10px] font-medium px-2.5 py-0.5 rounded-full shrink-0 ${
                      isHome
                        ? 'bg-[#e6f7f5] text-[#0d9488] dark:bg-[#0f2422] dark:text-[#2dd4bf]'
                        : 'bg-brand-light text-brand border border-brand/20'
                    }`}>
                    {user.role === 'SUPER_ADMIN' ? 'Admin' : 'OPD'}
                  </span>
                </div>
                <div className={`text-[11px] truncate font-mono ${isHome ? 'text-[#646464] dark:text-[#a3a3a3]' : 'text-ink-muted'}`}>
                  {user.email}
                </div>
              </div>
            )}

            {/* Grouped Navigation Links */}
            <div className="space-y-4">
              {MOBILE_NAV_SECTIONS.map((section) => (
                <div key={section.label} className="space-y-1">
                  <div
                    className={`text-[10px] font-semibold uppercase tracking-wider px-3 pb-1 ${
                      isHome ? 'text-[#646464] dark:text-[#a3a3a3]' : 'text-ink-muted font-bold'
                    }`}>
                    {section.label}
                  </div>
                  <nav className="space-y-0.5">
                    {section.items.map((item) => {
                      const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href + '/'))
                      const Icon = item.icon
                      const itemClasses = isHome
                        ? isActive
                          ? 'rounded-full bg-[#e6f7f5] text-[#0d9488] dark:bg-[#262626] dark:text-[#f5f5f5] font-medium'
                          : 'rounded-full text-[#505050] hover:text-[#050505] hover:bg-[#fafaf9] dark:text-[#c4c4c4] dark:hover:text-[#f5f5f5] dark:hover:bg-[#1c1c1c]'
                        : isActive
                          ? 'rounded-xl bg-brand text-white font-semibold shadow-2xs'
                          : 'rounded-xl text-ink-secondary hover:text-ink hover:bg-surface border border-transparent'

                      const iconClasses = isHome
                        ? isActive
                          ? 'text-[#0d9488] dark:text-[#f5f5f5]'
                          : 'text-[#646464] dark:text-[#a3a3a3]'
                        : isActive
                          ? 'text-white'
                          : 'text-ink-muted'

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileDrawerOpen(false)}
                          className={`flex items-center gap-3 px-3.5 py-2 text-[13px] transition-colors min-h-[40px] ${itemClasses}`}>
                          <Icon className={`w-4 h-4 shrink-0 ${iconClasses}`} />
                          <span className="flex-1">{item.label}</span>
                        </Link>
                      )
                    })}
                  </nav>
                </div>
              ))}
            </div>

            {/* Theme Mode Segmented Switcher (System, Dark, Light) */}
            <div
              className={`space-y-2 pt-3 border-t ${
                isHome ? 'border-[#e4e4e4] dark:border-[#242424]' : 'border-stroke/40'
              }`}>
              <div
                className={`text-[10px] font-semibold uppercase tracking-wider px-3 ${
                  isHome ? 'text-[#646464] dark:text-[#a3a3a3]' : 'text-ink-muted font-bold'
                }`}>
                Tampilan Tema
              </div>
              <div
                className={`grid grid-cols-3 p-1 gap-1 border ${
                  isHome
                    ? 'bg-[#fafaf9] dark:bg-[#141414] rounded-full border-[#e4e4e4] dark:border-[#303030]'
                    : 'bg-surface-subtle rounded-xl border-stroke/60'
                }`}>
                <button
                  type="button"
                  onClick={() => applyTheme('system')}
                  className={`py-2 text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isHome ? 'rounded-full' : 'rounded-lg'
                  } ${
                    themeMode === 'system'
                      ? isHome
                        ? 'bg-white dark:bg-[#262626] text-[#050505] dark:text-[#f5f5f5] shadow-xs font-semibold'
                        : 'bg-surface-elevated text-ink shadow-2xs font-semibold'
                      : isHome
                        ? 'text-[#646464] dark:text-[#a3a3a3] hover:text-[#050505] dark:hover:text-[#f5f5f5]'
                        : 'text-ink-muted hover:text-ink'
                  }`}>
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Sistem</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyTheme('light')}
                  className={`py-2 text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isHome ? 'rounded-full' : 'rounded-lg'
                  } ${
                    themeMode === 'light'
                      ? isHome
                        ? 'bg-white dark:bg-[#262626] text-[#050505] dark:text-[#f5f5f5] shadow-xs font-semibold'
                        : 'bg-surface-elevated text-ink shadow-2xs font-semibold'
                      : isHome
                        ? 'text-[#646464] dark:text-[#a3a3a3] hover:text-[#050505] dark:hover:text-[#f5f5f5]'
                        : 'text-ink-muted hover:text-ink'
                  }`}>
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span>Terang</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyTheme('dark')}
                  className={`py-2 text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isHome ? 'rounded-full' : 'rounded-lg'
                  } ${
                    themeMode === 'dark'
                      ? isHome
                        ? 'bg-white dark:bg-[#262626] text-[#050505] dark:text-[#f5f5f5] shadow-xs font-semibold'
                        : 'bg-surface-elevated text-ink shadow-2xs font-semibold'
                      : isHome
                        ? 'text-[#646464] dark:text-[#a3a3a3] hover:text-[#050505] dark:hover:text-[#f5f5f5]'
                        : 'text-ink-muted hover:text-ink'
                  }`}>
                  <Moon className="w-3.5 h-3.5 text-blue-400" />
                  <span>Gelap</span>
                </button>
              </div>
            </div>
          </div>

          {/* Drawer Footer: Dashboard Shortcut & Auth Action */}
          <div
            className={`p-4 border-t space-y-2 ${
              isHome
                ? 'bg-white dark:bg-[#0a0a0a] border-[#e4e4e4] dark:border-[#242424]'
                : 'bg-surface border-stroke'
            }`}>
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`w-full min-h-[44px] py-2.5 px-4 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    isHome
                      ? 'rounded-full bg-[#0d9488] hover:bg-[#0f766e] text-white active:scale-[0.98]'
                      : 'rounded-xl bg-brand hover:bg-brand-hover text-white shadow-2xs'
                  }`}>
                  <LayoutDashboard className="w-4 h-4" />
                  <span>{user.role === 'SUPER_ADMIN' ? 'Admin Dashboard' : 'Dashboard OPD'}</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className={`w-full min-h-[44px] py-2.5 px-4 border border-rose-200 dark:border-rose-900/40 bg-rose-50/60 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/40 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    isHome ? 'rounded-full' : 'rounded-xl'
                  }`}>
                  <LogOut className="w-4 h-4" />
                  <span>Keluar Akun</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileDrawerOpen(false)}
                className={`w-full min-h-[44px] py-2.5 px-4 text-xs font-medium flex items-center justify-center gap-2 transition-all ${
                  isHome
                    ? 'rounded-full bg-[#0d9488] hover:bg-[#0f766e] text-white active:scale-[0.98]'
                    : 'rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold shadow-hz-button'
                }`}>
                <LogIn className="w-4 h-4" />
                <span>Masuk ke Portal</span>
              </Link>
            )}
          </div>
        </aside>
      </div>
    </>
  )
}

export function EvaluationNavbarStatus({
  userRole,
  className,
  variant = 'navbar'
}: {
  userRole?: string
  className?: string
  variant?: 'navbar' | 'page'
}) {
  const [hasUnsaved, setHasUnsaved] = useState<boolean>(false)
  const [unsavedCount, setUnsavedCount] = useState<number>(0)
  const [justChanged, setJustChanged] = useState<boolean>(false)
  const prevHasUnsavedRef = useRef<boolean | null>(null)

  useEffect(() => {
    const handleStatusChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ hasUnsaved: boolean; count: number }>
      if (customEvent.detail) {
        const nextHasUnsaved = customEvent.detail.hasUnsaved
        const nextCount = customEvent.detail.count

        if (prevHasUnsavedRef.current !== null && prevHasUnsavedRef.current !== nextHasUnsaved) {
          setJustChanged(true)
          const popTimer = setTimeout(() => setJustChanged(false), 500)
          prevHasUnsavedRef.current = nextHasUnsaved
          setHasUnsaved(nextHasUnsaved)
          setUnsavedCount(nextCount)
          return () => clearTimeout(popTimer)
        }

        prevHasUnsavedRef.current = nextHasUnsaved
        setHasUnsaved(nextHasUnsaved)
        setUnsavedCount(nextCount)
      }
    }

    window.addEventListener('evaluation-status-change', handleStatusChange)
    return () => {
      window.removeEventListener('evaluation-status-change', handleStatusChange)
    }
  }, [])

  const tooltipText = hasUnsaved
    ? `Belum Disimpan (${unsavedCount} perubahan)`
    : 'Seluruh perubahan telah tersimpan'

  if (variant === 'page') {
    return (
      <div
        title={tooltipText}
        className={`${className || 'flex'} h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl border items-center gap-1.5 transition-colors shrink-0 ${
          hasUnsaved
            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300'
            : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
        } ${justChanged ? 'animate-status-pop' : ''}`}>
        {hasUnsaved ? (
          <>
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="text-xs font-medium">Belum Disimpan {unsavedCount > 0 ? `(${unsavedCount})` : ''}</span>
          </>
        ) : (
          <>
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span className="text-xs font-medium">Tersimpan</span>
          </>
        )}
      </div>
    )
  }

  // Variant: navbar
  return (
    <div
      title={tooltipText}
      className={`${className || 'flex'} relative h-9 w-9 sm:w-auto sm:px-3 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white dark:bg-surface-elevated dark:hover:bg-surface-subtle dark:border-stroke dark:text-ink items-center justify-center sm:justify-start gap-1.5 shrink-0 shadow-sm transition-all select-none ${
        justChanged ? 'animate-status-pop' : ''
      }`}>
      {hasUnsaved ? (
        <>
          <AlertCircle className="w-4 h-4 text-amber-300 dark:text-amber-400 shrink-0" />
          <span className="hidden sm:inline text-xs font-medium text-amber-200 dark:text-amber-300 whitespace-nowrap">
            Belum Disimpan {unsavedCount > 0 ? `(${unsavedCount})` : ''}
          </span>
          {unsavedCount > 0 && (
            <span className="sm:hidden absolute -top-1 -right-1 min-w-[18px] h-4.5 px-1 rounded-full bg-amber-500 text-white text-[9px] font-mono font-bold flex items-center justify-center border-2 border-brand dark:border-[#0B0C10] shadow-xs">
              {unsavedCount > 9 ? '9+' : unsavedCount}
            </span>
          )}
        </>
      ) : (
        <>
          <Check className="w-4 h-4 text-emerald-300 dark:text-emerald-400 shrink-0" />
          <span className="hidden sm:inline text-xs font-medium text-white/95 dark:text-ink whitespace-nowrap">
            Tersimpan
          </span>
        </>
      )}
    </div>
  )
}
