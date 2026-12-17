import fs from 'fs'
import path from 'path'
import Link from 'next/link'
import Image from 'next/image'
import { db } from '../services/db'
import { getCurrentUserAction } from '../actions/auth-actions'
import {
  ArrowRight,
  ArrowUpRight,
  TrendingUp,
  BookOpen,
  Building2,
  CheckCircle2,
  ImageIcon,
  Calendar,
  Clock,
  Star,
  Newspaper
} from 'lucide-react'
import { getPublishedArticlesAction } from '../actions/article-actions'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Beranda - PEKPPP.ext'
}

export const revalidate = 0

function resolveLandingImage(baseName: string): string | null {
  const extensions = ['jpg', 'jpeg', 'png', 'webp', 'avif']
  for (const ext of extensions) {
    const fileName = `${baseName}.${ext}`
    const fullPath = path.join(process.cwd(), 'public', 'images', 'landing', fileName)
    if (fs.existsSync(fullPath)) {
      return `/images/landing/${fileName}`
    }
  }
  return null
}

export default async function HomePage() {
  const currentUser = await getCurrentUserAction()
  const activePeriod = await db.evaluationPeriod.findFirst({
    where: { isOpen: true },
    orderBy: { year: 'desc' }
  })
  const activeYear = activePeriod?.year || new Date().getFullYear()

  // Ambil 3 artikel publikasi terbaru untuk etalase landing page
  const latestArticlesRes = await getPublishedArticlesAction({ page: 1, limit: 3 })
  const latestArticles = latestArticlesRes.success && latestArticlesRes.items ? latestArticlesRes.items : []

  // Resolve optional uploaded custom landing images
  const heroImageSrc = fs.existsSync(path.join(process.cwd(), 'public', 'kantor.webp'))
    ? '/kantor.webp'
    : resolveLandingImage('hero-kubar')

  // Determine user dashboard target
  const dashboardLink = currentUser
    ? currentUser.role === 'SUPER_ADMIN'
      ? '/admin'
      : '/opd'
    : '/login'

  // 6 Aspek PEKPPP
  const aspects = [
    {
      code: 'A1',
      name: 'Kebijakan Pelayanan',
      weight: '24%',
      weightValue: 24,
      badgeColor: 'bg-[#e6f7f5] text-[#0d9488] dark:bg-[#0f2926] dark:text-[#5eead4]',
      barColor: 'bg-[#0d9488] dark:bg-[#14b8a6]',
      chips: ['Standar Pelayanan', 'Maklumat', 'SPM', 'SKM']
    },
    {
      code: 'A2',
      name: 'Profesionalisme SDM',
      weight: '25%',
      weightValue: 25,
      badgeColor: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      barColor: 'bg-emerald-600 dark:bg-emerald-500',
      chips: ['Kompetensi', 'Kode Etik', 'Budaya Layanan', 'Reward & Sanksi']
    },
    {
      code: 'A3',
      name: 'Sarana & Prasarana',
      weight: '18%',
      weightValue: 18,
      badgeColor: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
      barColor: 'bg-amber-500',
      chips: ['Fasilitas Loket', 'Ramah Rentan & Disabilitas']
    },
    {
      code: 'A4',
      name: 'Sistem Informasi (SIPP)',
      weight: '11%',
      weightValue: 11,
      badgeColor: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
      barColor: 'bg-violet-600 dark:bg-violet-500',
      chips: ['Portal SIPP & Web', 'Keterbukaan Tarif & Alur']
    },
    {
      code: 'A5',
      name: 'Konsultasi & Pengaduan',
      weight: '10%',
      weightValue: 10,
      badgeColor: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      barColor: 'bg-rose-600 dark:bg-rose-500',
      chips: ['Kanal Aduan Langsung', 'Integrasi SP4N-LAPOR!']
    },
    {
      code: 'A6',
      name: 'Inovasi Pelayanan Publik',
      weight: '12%',
      weightValue: 12,
      badgeColor: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300',
      barColor: 'bg-cyan-600 dark:bg-cyan-500',
      chips: ['Terobosan Layanan', 'Replikasi Nasional']
    }
  ]

  // Workflow Stages: Concise 4-step sequence
  const workflowSteps = [
    {
      stepNum: '1',
      formCode: 'F-01 & F-03',
      title: 'Evaluasi Mandiri & Survei',
      actor: 'Unit Lokus & Masyarakat',
      desc: 'Unit layanan mengisi 31 indikator F-01 beserta bukti dukung digital, sekaligus menghimpun survei kepuasan F-03 dari responden.'
    },
    {
      stepNum: '2',
      formCode: 'F-02 Sementara',
      title: 'Verifikasi & Penilaian Daerah',
      actor: 'Bagian Organisasi Setdakab',
      desc: 'Tim evaluator memeriksa keabsahan berkas, melakukan klarifikasi lapangan, dan menetapkan skor penilaian sementara kabupaten.'
    },
    {
      stepNum: '3',
      formCode: 'Validasi Provinsi',
      title: 'Telaah & Validasi Berjenjang',
      actor: 'Biro Organisasi Setda Provinsi',
      desc: 'Hasil penilaian sementara kabupaten ditelaah dan divalidasi kelayakannya di tingkat provinsi sebelum masuk tahap nasional.'
    },
    {
      stepNum: '4',
      formCode: 'Penetapan IPP',
      title: 'Pengolahan & Nilai Akhir',
      actor: 'Kementerian PAN-RB',
      desc: 'Kementerian PAN-RB mengolah hasil tervalidasi untuk menetapkan skor akhir IPP, predikat mutu, dan rekomendasi perbaikan.'
    }
  ]

  return (
    <div className="sumopod-landing w-full">
      {/* ── 1. Hero Section (Compact Editorial) ── */}
      <section className="w-full pt-24 sm:pt-28 pb-14 lg:pb-16">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="max-w-[700px] mx-auto text-center flex flex-col items-center">
            {/* Static Period Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white dark:bg-[#1c1c1c] border border-black/10 dark:border-white/15 shadow-[0_2px_6px_rgba(0,0,0,0.04)] text-xs font-medium text-[#050505] dark:text-[#f5f5f5] mb-5 select-none">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0d9488] dark:bg-[#14b8a6]" />
              <span>Agenda Penilaian PEKPPP {activeYear}</span>
            </div>

            {/* Display H1 */}
            <h1 className="font-display text-[clamp(2rem,4.4vw,2.9rem)] font-medium leading-[1.14] tracking-[-0.035em] text-[#050505] dark:text-[#f5f5f5] text-balance">
              Evaluasi Mandiri PEKPPP Kabupaten Kutai Barat
            </h1>

            {/* Concise Subcopy */}
            <p className="mt-3.5 text-sm sm:text-base text-[#505050] dark:text-[#c4c4c4] leading-relaxed max-w-[54ch]">
              Kelola pengisian F-01, verifikasi bukti dukung standar pelayanan, dan pantau Indeks Pelayanan Publik (IPP) dalam satu portal.
            </p>

            {/* Compact-Medium Pill CTAs */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href={dashboardLink}
                className="sp-pressable inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#0d9488] hover:bg-[#0f766e] text-white text-[13.5px] font-medium">
                <span>{currentUser ? 'Buka Dasbor' : 'Masuk Portal'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>

              <Link
                href="/hasil"
                className="sp-pressable inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#e6f7f5] hover:bg-[#ccfbf1] text-[#0d9488] dark:bg-[#262626] dark:hover:bg-[#323232] dark:text-[#f5f5f5] text-[13.5px] font-medium">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Rekapitulasi IPP</span>
              </Link>

              <Link
                href="/alur-proses"
                className="sp-pressable inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-[#505050] hover:text-[#050505] dark:text-[#c4c4c4] dark:hover:text-[#f5f5f5] text-[13.5px] font-medium">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Alur Kerja</span>
              </Link>
            </div>
          </div>

          {/* Hero Visual Showcase Frame */}
          <div className="mt-10 sm:mt-12">
            <div className="relative max-w-[900px] mx-auto rounded-[18px] border border-[#e4e4e4] dark:border-[#303030] bg-[#fafaf9] dark:bg-[#141414] p-2 sm:p-2.5 shadow-[0_16px_40px_rgba(17,24,39,0.05)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.4)]">
              {heroImageSrc ? (
                <div className="relative w-full aspect-[16/9] sm:aspect-[21/10] rounded-[12px] overflow-hidden group">
                  <Image
                    src={heroImageSrc}
                    alt="Penyelenggaraan Pelayanan Publik Kutai Barat"
                    fill
                    priority
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  <div className="absolute bottom-3.5 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-white text-xs">
                    <span className="font-medium tracking-tight">
                      Sempekat Bersama Kita Pasti Bisa
                    </span>
                    <span className="font-mono text-[11px] bg-black/45 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/20">
                      PEKPPP {activeYear}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="relative w-full aspect-[16/9] sm:aspect-[21/10] rounded-[12px] border border-[#e4e4e4] dark:border-[#2a2a2a] bg-white dark:bg-[#1c1c1c] flex flex-col justify-between p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#e4e4e4] dark:bg-[#3a3a3a]" />
                      <span className="w-2 h-2 rounded-full bg-[#e4e4e4] dark:bg-[#3a3a3a]" />
                      <span className="w-2 h-2 rounded-full bg-[#e4e4e4] dark:bg-[#3a3a3a]" />
                    </div>
                    <span className="text-[11px] font-mono text-[#646464] dark:text-[#a3a3a3] bg-[#fafaf9] dark:bg-[#141414] px-2.5 py-0.5 rounded-full border border-[#e4e4e4] dark:border-[#303030]">
                      PEKPPP {activeYear}
                    </span>
                  </div>
                  <div className="my-auto text-center flex flex-col items-center gap-2.5">
                    <div className="w-12 h-12 rounded-xl bg-[#f0fdfa] dark:bg-[#0f2422] text-[#0d9488] dark:text-[#2dd4bf] flex items-center justify-center">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-medium text-[#050505] dark:text-[#f5f5f5]">
                      Sentra Pelayanan Publik Terpadu &amp; Maklumat Standar Pelayanan
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-[#e4e4e4] dark:border-[#303030] text-[11px] text-[#646464] dark:text-[#a3a3a3]">
                    <span>Kabupaten Kutai Barat</span>
                    <span className="font-mono">PEKPPP {activeYear}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── 2A. Mengenal PEKPPP ── */}
      <section className="w-full pb-14 sm:pb-16">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-3.5">
              <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#f0fdfa] dark:bg-[#0f2422] text-[#0d9488] dark:text-[#2dd4bf] text-[11px] font-mono font-semibold uppercase tracking-wide">
                01 &bull; Kerangka Evaluasi
              </span>

              <h2 className="font-display text-[26px] sm:text-[32px] font-normal leading-[1.2] tracking-[-0.025em] text-[#050505] dark:text-[#f5f5f5]">
                Apa itu PEKPPP?
              </h2>

              <p className="text-sm text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                Instrumen resmi Kementerian PAN-RB (<strong className="font-semibold text-[#050505] dark:text-[#f5f5f5]">PermenPAN-RB No. 29/2022</strong>) untuk mengukur kepatuhan, tata kelola, dan mutu unit penyelenggara pelayanan publik secara berkala.
              </p>

              <ul className="space-y-2 pt-0.5">
                {[
                  'Standar pelayanan & profesionalisme SDM yang terukur',
                  'Sarana ramah kelompok rentan & keterbukaan informasi SIPP',
                  'Responsivitas pengaduan serta inovasi pelayanan publik'
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[13px] text-[#050505] dark:text-[#e5e5e5]">
                    <CheckCircle2 className="w-4 h-4 text-[#0d9488] dark:text-[#2dd4bf] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-1">
                <Link
                  href="/panduan"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0d9488] dark:text-[#2dd4bf] hover:underline">
                  <span>Panduan &amp; bobot penilaian</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-[18px] bg-[#0d9488] dark:bg-[#11302d] p-3.5 sm:p-5 overflow-hidden group">
                <div className="relative w-full aspect-[16/10] rounded-[10px] overflow-hidden bg-white dark:bg-[#141414]">
                  <Image
                    src="/images/landing/tentang-pekppp.png"
                    alt="Ilustrasi Standar Evaluasi PEKPPP"
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2B. Peran & Kedudukan Portal ── */}
      <section className="w-full pb-14 sm:pb-16">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="rounded-[16px] border border-[#e4e4e4] dark:border-[#303030] bg-white dark:bg-[#1c1c1c] p-6 sm:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-3.5">
                <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono font-semibold uppercase tracking-wide">
                  02 &bull; Kedudukan Sistem
                </span>

                <h2 className="font-display text-[26px] sm:text-[32px] font-normal leading-[1.2] tracking-[-0.025em] text-[#050505] dark:text-[#f5f5f5]">
                  Satu Ruang Pra-Evaluasi Daerah
                </h2>

                <p className="text-sm text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                  Menyatukan pengisian mandiri F-01, repositori bukti dukung, dan asistensi Bagian Organisasi sebelum sinkronisasi ke portal <em className="text-[#050505] dark:text-[#e5e5e5] not-italic font-medium">evaluasi.menpan.go.id</em>.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {[
                    { title: 'Terpadu', desc: 'F-01 & bukti dalam satu alur' },
                    { title: 'Living Document', desc: 'Arsip berkelanjutan tiap tahun' },
                    { title: 'Asistensi Dini', desc: 'Telaah awal sebelum batas akhir' }
                  ].map((pill) => (
                    <div
                      key={pill.title}
                      className="rounded-[10px] bg-[#fafaf9] dark:bg-[#141414] border border-[#e4e4e4] dark:border-[#303030] p-3">
                      <div className="text-xs font-semibold text-[#050505] dark:text-[#f5f5f5]">
                        {pill.title}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#646464] dark:text-[#a3a3a3] leading-snug">
                        {pill.desc}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-1">
                  <Link
                    href="/alur-proses"
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0d9488] dark:text-[#2dd4bf] hover:underline">
                    <span>Lihat tahapan asistensi</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative w-full aspect-[16/9] rounded-[12px] bg-[#fafaf9] dark:bg-[#141414] border border-[#e4e4e4] dark:border-[#303030] p-4 flex items-center justify-center overflow-hidden">
                  <Image
                    src="/images/landing/peran-website.svg"
                    alt="Diagram Unifikasi: Tiga Sistem Masuk Corong Menjadi Satu Layar Terpadu"
                    fill
                    className="object-contain p-4"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Apa yang Dinilai? (6 Aspek Grid) ── */}
      <section className="w-full pb-14 sm:pb-16">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#f0fdfa] dark:bg-[#0f2422] text-[#0d9488] dark:text-[#2dd4bf] text-[11px] font-mono font-semibold uppercase tracking-wide">
                03 &bull; Dimensi Penilaian
              </span>
              <h2 className="font-display text-[26px] sm:text-[32px] font-normal leading-[1.2] tracking-[-0.025em] text-[#050505] dark:text-[#f5f5f5]">
                6 Aspek Penilaian
              </h2>
              <p className="text-sm text-[#505050] dark:text-[#c4c4c4]">
                Tolok ukur standar Kementerian PAN-RB dengan total bobot 100%.
              </p>
            </div>

            <Link
              href="/wiki"
              className="sp-pressable inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#e6f7f5] hover:bg-[#ccfbf1] text-[#0d9488] dark:bg-[#262626] dark:hover:bg-[#323232] dark:text-[#f5f5f5] text-xs font-medium shrink-0 self-start sm:self-auto">
              <span>Rincian 31 Indikator</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {aspects.map((aspect) => (
              <div
                key={aspect.code}
                className="sp-card rounded-[14px] p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${aspect.badgeColor}`}>
                      {aspect.code}
                    </span>
                    <span className="font-display text-xl font-medium text-[#050505] dark:text-[#f5f5f5] tabular-nums">
                      {aspect.weight}
                    </span>
                  </div>

                  <h3 className="text-[15px] font-medium text-[#050505] dark:text-[#f5f5f5] leading-snug">
                    {aspect.name}
                  </h3>

                  <div className="flex flex-wrap gap-1.5">
                    {aspect.chips.map((chip) => (
                      <span
                        key={chip}
                        className="text-[11px] text-[#505050] dark:text-[#c4c4c4] bg-[#fafaf9] dark:bg-[#141414] border border-[#e4e4e4] dark:border-[#303030] px-2 py-0.5 rounded-full">
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="h-1 w-full rounded-full bg-[#f0f0ef] dark:bg-[#262626] overflow-hidden">
                  <div
                    style={{ width: `${aspect.weightValue * 2.5}%` }}
                    className={`h-full rounded-full ${aspect.barColor}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 4. Tahapan Penyelenggaraan Evaluasi ── */}
      <section className="w-full pb-14 sm:pb-16">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#f0fdfa] dark:bg-[#0f2422] text-[#0d9488] dark:text-[#2dd4bf] text-[11px] font-mono font-semibold uppercase tracking-wide">
                04 &bull; Alur Siklus
              </span>
              <h2 className="font-display text-[26px] sm:text-[32px] font-normal leading-[1.2] tracking-[-0.025em] text-[#050505] dark:text-[#f5f5f5]">
                Tahapan Evaluasi
              </h2>
              <p className="text-sm text-[#505050] dark:text-[#c4c4c4]">
                Alur berjenjang dari unit lokus hingga penetapan nilai akhir kementerian.
              </p>
            </div>

            <Link
              href="/alur-proses"
              className="sp-pressable inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#e6f7f5] hover:bg-[#ccfbf1] text-[#0d9488] dark:bg-[#262626] dark:hover:bg-[#323232] dark:text-[#f5f5f5] text-xs font-medium shrink-0 self-start sm:self-auto">
              <span>Diagram Alur Resmi</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {workflowSteps.map((wf) => (
              <div
                key={wf.stepNum}
                className="sp-card rounded-[14px] p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#0d9488] text-white font-mono text-[11px] font-semibold flex items-center justify-center">
                      0{wf.stepNum}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-[#0d9488] dark:text-[#2dd4bf] bg-[#f0fdfa] dark:bg-[#0f2422] px-2 py-0.5 rounded-full">
                      {wf.formCode}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#646464] dark:text-[#a3a3a3]">
                    {wf.actor}
                  </span>
                </div>

                <h3 className="font-display text-lg font-medium text-[#050505] dark:text-[#f5f5f5] tracking-[-0.015em]">
                  {wf.title}
                </h3>

                <p className="text-[13px] text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                  {wf.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 5. Pusat Akses & Portal Kerja ── */}
      <section className="w-full pb-14 sm:pb-16">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-6">
          <div className="space-y-1.5">
            <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#f0fdfa] dark:bg-[#0f2422] text-[#0d9488] dark:text-[#2dd4bf] text-[11px] font-mono font-semibold uppercase tracking-wide">
              05 &bull; Navigasi Cepat
            </span>
            <h2 className="font-display text-[26px] sm:text-[32px] font-normal leading-[1.2] tracking-[-0.025em] text-[#050505] dark:text-[#f5f5f5]">
              Pusat Akses &amp; Portal Kerja
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-4">
            <Link
              href={dashboardLink}
              className="sp-card md:col-span-6 rounded-[14px] p-5 flex flex-col justify-between gap-4 group">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-full bg-[#e6f7f5] dark:bg-[#0f2422] text-[#0d9488] dark:text-[#2dd4bf] flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#646464] group-hover:text-[#0d9488] dark:group-hover:text-[#2dd4bf] transition-colors" />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2">
                  <h3 className="font-display text-lg font-medium text-[#050505] dark:text-[#f5f5f5]">
                    Dasbor Kerja Evaluasi
                  </h3>
                  <span className="text-[10px] font-semibold text-[#0d9488] dark:text-[#2dd4bf] bg-[#f0fdfa] dark:bg-[#0f2422] px-2 py-0.5 rounded-full">
                    Pintu Utama
                  </span>
                </div>
                <p className="text-[13px] text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                  Pengisian mandiri F-01 perangkat daerah dan verifikasi F-02 Tim Penilai.
                </p>
              </div>
            </Link>

            <Link
              href="/hasil"
              className="sp-card md:col-span-3 rounded-[14px] p-5 flex flex-col justify-between gap-4 group">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#646464] group-hover:text-[#0d9488] dark:group-hover:text-[#2dd4bf] transition-colors" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-medium text-[#050505] dark:text-[#f5f5f5]">
                  Rekapitulasi IPP
                </h3>
                <p className="text-[13px] text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                  Peringkat skor indeks dan predikat mutu seluruh lokus.
                </p>
              </div>
            </Link>

            <Link
              href="/wiki"
              className="sp-card md:col-span-3 rounded-[14px] p-5 flex flex-col justify-between gap-4 group">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-full bg-[#f0fdfa] dark:bg-[#0f2422] text-[#0d9488] dark:text-[#2dd4bf] flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#646464] group-hover:text-[#0d9488] dark:group-hover:text-[#2dd4bf] transition-colors" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-medium text-[#050505] dark:text-[#f5f5f5]">
                  Wiki Indikator
                </h3>
                <p className="text-[13px] text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                  Panduan 6 aspek, bobot instrumen, dan syarat bukti dukung.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ── 6. Kabar & Publikasi Terbaru ── */}
      {latestArticles.length > 0 && (
        <section className="w-full pb-14 sm:pb-16">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1.5">
                <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#f0fdfa] dark:bg-[#0f2422] text-[#0d9488] dark:text-[#2dd4bf] text-[11px] font-mono font-semibold uppercase tracking-wide">
                  06 &bull; Warta &amp; Sosialisasi
                </span>
                <h2 className="font-display text-[26px] sm:text-[32px] font-normal leading-[1.2] tracking-[-0.025em] text-[#050505] dark:text-[#f5f5f5]">
                  Kabar Terkini
                </h2>
              </div>

              <Link
                href="/kabar"
                className="sp-pressable inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#e6f7f5] hover:bg-[#ccfbf1] text-[#0d9488] dark:bg-[#262626] dark:hover:bg-[#323232] dark:text-[#f5f5f5] text-xs font-medium shrink-0 self-start sm:self-auto">
                <span>Semua Artikel</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {latestArticles.map((article) => {
                const coverUrl = article.coverImageAsset?.fileUrl
                  ? article.coverImageAsset.fileUrl.startsWith('http') ||
                    article.coverImageAsset.fileUrl.startsWith('/')
                    ? article.coverImageAsset.fileUrl
                    : `/api/media/${article.coverImageAsset.id}/preview`
                  : null

                return (
                  <article
                    key={article.id}
                    className="sp-card rounded-[14px] overflow-hidden flex flex-col group">
                    <div className="p-2 pb-0">
                      <Link
                        href={`/kabar/${article.slug}`}
                        className="relative aspect-video w-full rounded-[9px] bg-[#fafaf9] dark:bg-[#141414] overflow-hidden block">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={article.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#646464]">
                            <Newspaper className="w-9 h-9 stroke-[1.2] opacity-30 text-[#0d9488]" />
                          </div>
                        )}

                        {article.isFeatured && (
                          <div className="absolute top-2 right-2 z-10 pointer-events-none">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                              <Star className="w-2.5 h-2.5 fill-white stroke-white" />
                              <span>Sorotan</span>
                            </span>
                          </div>
                        )}
                      </Link>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#646464] dark:text-[#a3a3a3]">
                          <Calendar className="w-3 h-3" />
                          <span>
                            {new Intl.DateTimeFormat('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            }).format(new Date(article.publishedAt || article.createdAt))}
                          </span>
                          <span>&bull;</span>
                          <Clock className="w-3 h-3" />
                          <span>{article.readingTime || 2} min</span>
                        </div>

                        <h3 className="text-[15px] font-medium text-[#050505] dark:text-[#f5f5f5] line-clamp-2 leading-snug group-hover:text-[#0d9488] dark:group-hover:text-[#2dd4bf] transition-colors">
                          <Link href={`/kabar/${article.slug}`}>{article.title}</Link>
                        </h3>

                        {article.excerpt && (
                          <p className="text-xs text-[#505050] dark:text-[#c4c4c4] line-clamp-2 leading-relaxed">
                            {article.excerpt}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[#e4e4e4] dark:border-[#303030] flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-5 h-5 rounded-full bg-[#e6f7f5] dark:bg-[#0f2422] text-[#0d9488] dark:text-[#2dd4bf] flex items-center justify-center text-[10px] font-bold shrink-0">
                            {article.authorName.charAt(0)}
                          </div>
                          <span className="text-[#505050] dark:text-[#c4c4c4] text-[11px] truncate">
                            {article.authorName}
                          </span>
                        </div>

                        <Link
                          href={`/kabar/${article.slug}`}
                          className="inline-flex items-center gap-1 text-[#0d9488] dark:text-[#2dd4bf] font-medium hover:underline shrink-0">
                          <span>Baca</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── 7. Pre-Footer CTA Banner (Compact) ── */}
      <section className="w-full pb-16">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="rounded-[20px] bg-[#0f766e] dark:bg-[#1f2928] text-white p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-[52ch]">
              <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-white/15 text-white text-[11px] font-mono font-semibold uppercase tracking-wide">
                PEKPPP {activeYear}
              </span>
              <h2 className="font-display text-[24px] sm:text-[30px] font-medium leading-[1.2] tracking-[-0.025em] text-white">
                Siap Melengkapi Evaluasi Perangkat Daerah Anda?
              </h2>
              <p className="text-sm text-white/80 leading-relaxed">
                Masuk ke portal untuk mengisi F-01, mengunggah bukti dukung, dan memantau progres verifikasi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href={dashboardLink}
                className="sp-pressable inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-white hover:bg-[#f0fdfa] text-[#0f766e] text-[13.5px] font-medium">
                <span>{currentUser ? 'Buka Dasbor' : 'Masuk Portal'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                href="/panduan"
                className="sp-pressable inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-white text-[13.5px] font-medium">
                <span>Panduan</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
