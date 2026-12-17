'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Monitor, Sun, Moon } from 'lucide-react'

export function Footer() {
  const pathname = usePathname()
  const [themeMode, setThemeMode] = useState<'system' | 'light' | 'dark'>('system')

  useEffect(() => {
    try {
      const stored = (localStorage.getItem('pekppp-theme') as 'system' | 'light' | 'dark') || 'system'
      setThemeMode(stored)
    } catch {}
  }, [])

  const applyTheme = (mode: 'system' | 'light' | 'dark') => {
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

  // Do not render marketing footer on admin, opd, or focused evaluation screens
  if (pathname?.startsWith('/admin') || pathname?.startsWith('/opd') || pathname?.startsWith('/evaluasi')) {
    return null
  }

  return (
    <footer className="relative z-40 mt-auto border-t border-[#e4e4e4] dark:border-[#242424] bg-white dark:bg-[#111111]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 2xl:px-0 py-12 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#e4e4e4] dark:border-[#242424]">
          {/* Brand & Info */}
          <div className="md:col-span-5 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-7 h-7 flex items-center justify-center shrink-0">
                <Image
                  src="/kubar.png"
                  alt="Logo Kutai Barat"
                  width={28}
                  height={28}
                  className="w-full h-full object-contain dark:grayscale dark:contrast-125"
                />
              </div>
              <span className="font-semibold text-base tracking-tight text-[#050505] dark:text-[#f5f5f5]">
                PEKPPP.ext
              </span>
            </Link>
            <p className="text-sm text-[#505050] dark:text-[#a3a3a3] leading-relaxed max-w-[38ch]">
              Platform pra-evaluasi mandiri penyelenggaraan pelayanan publik Bagian Organisasi Setdakab Kabupaten Kutai Barat.
            </p>
          </div>

          {/* Navigasi */}
          <div className="md:col-span-3 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#050505] dark:text-[#f5f5f5]">
              Navigasi
            </div>
            <ul className="space-y-2 text-sm text-[#505050] dark:text-[#a3a3a3]">
              <li>
                <Link href="/alur-proses" className="hover:text-[#0d9488] dark:hover:text-[#f5f5f5] transition-colors">
                  Alur Proses
                </Link>
              </li>
              <li>
                <Link href="/hasil" className="hover:text-[#0d9488] dark:hover:text-[#f5f5f5] transition-colors">
                  Hasil Evaluasi (IPP)
                </Link>
              </li>
              <li>
                <Link href="/kabar" className="hover:text-[#0d9488] dark:hover:text-[#f5f5f5] transition-colors">
                  Kabar &amp; Artikel
                </Link>
              </li>
              <li>
                <Link href="/lapor" className="hover:text-[#0d9488] dark:hover:text-[#f5f5f5] transition-colors">
                  Lapor &amp; Bantuan
                </Link>
              </li>
            </ul>
          </div>

          {/* Referensi */}
          <div className="md:col-span-4 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#050505] dark:text-[#f5f5f5]">
              Referensi &amp; Panduan
            </div>
            <ul className="space-y-2 text-sm text-[#505050] dark:text-[#a3a3a3]">
              <li>
                <Link href="/wiki" className="hover:text-[#0d9488] dark:hover:text-[#f5f5f5] transition-colors">
                  Wiki 6 Aspek &amp; 31 Indikator
                </Link>
              </li>
              <li>
                <Link href="/contoh-berkas" className="hover:text-[#0d9488] dark:hover:text-[#f5f5f5] transition-colors">
                  Contoh Berkas Bukti Dukung
                </Link>
              </li>
              <li>
                <Link href="/panduan" className="hover:text-[#0d9488] dark:hover:text-[#f5f5f5] transition-colors">
                  Panduan Penilaian
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#0d9488] dark:hover:text-[#f5f5f5] transition-colors">
                  Masuk Portal Evaluasi
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright + 3-Way Icon-Only Pill Theme Switcher */}
        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="text-xs text-[#646464] dark:text-[#a3a3a3]">
            &copy; {new Date().getFullYear()} PEKPPP.ext &mdash; Bagian Organisasi Setdakab Kutai Barat.
          </div>

          <div
            role="group"
            aria-label="Pilih tema warna"
            className="inline-flex items-center p-1 rounded-full bg-[#fafaf9] dark:bg-[#1c1c1c] border border-[#e4e4e4] dark:border-[#303030] gap-0.5">
            <button
              type="button"
              onClick={() => applyTheme('system')}
              title="Tema Sistem"
              aria-label="Tema Sistem"
              className={`w-7 h-7 rounded-full inline-flex items-center justify-center transition-all cursor-pointer ${
                themeMode === 'system'
                  ? 'bg-white dark:bg-[#2a2a2a] text-[#050505] dark:text-[#f5f5f5] shadow-xs'
                  : 'text-[#646464] dark:text-[#a3a3a3] hover:text-[#050505] dark:hover:text-[#f5f5f5]'
              }`}>
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyTheme('light')}
              title="Tema Terang"
              aria-label="Tema Terang"
              className={`w-7 h-7 rounded-full inline-flex items-center justify-center transition-all cursor-pointer ${
                themeMode === 'light'
                  ? 'bg-white dark:bg-[#2a2a2a] text-[#050505] dark:text-[#f5f5f5] shadow-xs'
                  : 'text-[#646464] dark:text-[#a3a3a3] hover:text-[#050505] dark:hover:text-[#f5f5f5]'
              }`}>
              <Sun className="w-3.5 h-3.5 text-amber-500" />
            </button>
            <button
              type="button"
              onClick={() => applyTheme('dark')}
              title="Tema Gelap"
              aria-label="Tema Gelap"
              className={`w-7 h-7 rounded-full inline-flex items-center justify-center transition-all cursor-pointer ${
                themeMode === 'dark'
                  ? 'bg-white dark:bg-[#2a2a2a] text-[#050505] dark:text-[#f5f5f5] shadow-xs'
                  : 'text-[#646464] dark:text-[#a3a3a3] hover:text-[#050505] dark:hover:text-[#f5f5f5]'
              }`}>
              <Moon className="w-3.5 h-3.5 text-[#0d9488] dark:text-[#2dd4bf]" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
