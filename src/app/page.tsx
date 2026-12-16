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

  // Real database counts
  const unitsCount = await db.unit.count({ where: { isActive: true } })
  const evaluationsCount = await db.evaluation.count({ where: { year: activeYear } })
  const indicatorsCount = await db.indicator.count()

  const activeUnitsDisplay = evaluationsCount > 0 ? evaluationsCount : unitsCount
  const activeIndicatorsDisplay = indicatorsCount > 0 ? indicatorsCount : 31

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
      badgeColor: 'bg-[#e8ebfd] text-[#1433d6] dark:bg-[#1b2244] dark:text-[#93a8ff]',
      barColor: 'bg-[#1433d6] dark:bg-[#4d6bff]',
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

  // Workflow Stages: Clean 4-step sequence
  const workflowSteps = [
    {
      stepNum: '1',
      formCode: 'Formulir F-01 & F-03',
      title: 'Evaluasi Mandiri & Survei Responden',
      actor: 'Unit Lokus Layanan & Responden',
      desc: 'Unit penyelenggara pelayanan publik melaksanakan pengisian mandiri atas 31 indikator kinerja standar pelayanan (Formulir F-01) serta mengunggah dokumen bukti dukung digital. Bersamaan dengan proses tersebut, kuesioner survei Formulir F-03 didistribusikan kepada masyarakat penerima layanan.'
    },
    {
      stepNum: '2',
      formCode: 'Formulir F-02 (Penilaian Sementara)',
      title: 'Verifikasi & Penilaian Sementara Daerah',
      actor: 'Bagian Organisasi Setdakab',
      desc: 'Tim Evaluator Bagian Organisasi Setdakab memeriksa keabsahan dokumen bukti dukung, menyelenggarakan klarifikasi faktual dan uji petik lapangan, kemudian menetapkan skor penilaian sementara tingkat kabupaten.'
    },
    {
      stepNum: '3',
      formCode: 'Validasi Provinsi',
      title: 'Validasi Hasil Evaluasi Kabupaten',
      actor: 'Biro Organisasi Setda Provinsi',
      desc: 'Hasil evaluasi dan penilaian sementara dari tingkat kabupaten disampaikan kepada Biro Organisasi Setda Provinsi untuk ditelaah, diverifikasi, dan divalidasi kelayakannya.'
    },
    {
      stepNum: '4',
      formCode: 'Indeks Pelayanan Publik (IPP)',
      title: 'Pengolahan & Penetapan Nilai Akhir',
      actor: 'Kementerian PAN-RB',
      desc: 'Seluruh hasil evaluasi yang telah divalidasi diolah secara nasional oleh Kementerian PAN-RB guna penetapan nilai akhir definitif (skor kompilasi 100%), predikat mutu pelayanan, serta penerbitan rekomendasi perbaikan resmi.'
    }
  ]

  return (
    <div className="sumopod-landing w-full">
      {/* ── 1. Hero Section (SumoPod Centered Editorial Style) ── */}
      <section className="w-full pt-28 sm:pt-32 lg:pt-36 pb-20 lg:pb-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 2xl:px-0">
          <div className="max-w-[820px] mx-auto text-center flex flex-col items-center">
            {/* Trust / Period Pill (Static, non-clickable) */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white dark:bg-[#1c1c1c] border border-black/10 dark:border-white/15 shadow-[0_2px_8px_rgba(0,0,0,0.06)] text-[13px] font-medium text-[#050505] dark:text-[#f5f5f5] mb-7 select-none">
              <span className="w-2 h-2 rounded-full bg-[#1433d6] dark:bg-[#5b76ff]" />
              <span>Agenda Penilaian PEKPPP {activeYear}</span>
            </div>

            {/* Display H1 */}
            <h1 className="font-display text-[clamp(2.35rem,5.5vw,3.5rem)] font-light leading-[1.18] tracking-[-0.045em] text-[#050505] dark:text-[#f5f5f5] text-balance">
              Sistem Evaluasi Mandiri PEKPPP Kabupaten Kutai Barat
            </h1>

            {/* Subcopy */}
            <p className="mt-5 text-base sm:text-lg text-[#505050] dark:text-[#c4c4c4] leading-relaxed max-w-[60ch]">
              Pusat kendali evaluasi mandiri perangkat daerah, verifikasi berkas bukti dukung standar pelayanan, dan penetapan Indeks Pelayanan Publik (IPP) terpadu.
            </p>

            {/* Primary Pill CTAs */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={dashboardLink}
                className="sp-pressable inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1433d6] hover:bg-[#0b25ae] text-white text-[15px] font-medium tracking-[-0.01em]"
              >
                <span>{currentUser ? 'Buka Dasbor Saya' : 'Masuk Portal Evaluasi'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>

              <Link
                href="/hasil"
                className="sp-pressable inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#e8ebfd] hover:bg-[#dce1fb] text-[#1433d6] dark:bg-[#262626] dark:hover:bg-[#323232] dark:text-[#f5f5f5] text-[15px] font-medium tracking-[-0.01em]"
              >
                <TrendingUp className="w-4 h-4" />
                <span>Rekapitulasi Nilai IPP</span>
              </Link>

              <Link
                href="/alur-proses"
                className="sp-pressable inline-flex items-center gap-1.5 px-5 py-3 rounded-full text-[#505050] hover:text-[#050505] dark:text-[#c4c4c4] dark:hover:text-[#f5f5f5] text-[15px] font-medium"
              >
                <BookOpen className="w-4 h-4" />
                <span>Alur Kerja</span>
              </Link>
            </div>
          </div>

          {/* Hero Visual Showcase Frame */}
          <div className="mt-14 sm:mt-16">
            <div className="relative max-w-[960px] mx-auto rounded-[20px] border border-[#e4e4e4] dark:border-[#303030] bg-[#fafaf9] dark:bg-[#141414] p-2.5 sm:p-3.5 shadow-[0_20px_50px_rgba(17,24,39,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
              {heroImageSrc ? (
                <div className="relative w-full aspect-[16/9] sm:aspect-[21/10] rounded-[14px] overflow-hidden group">
                  <Image
                    src={heroImageSrc}
                    alt="Penyelenggaraan Pelayanan Publik Kutai Barat"
                    fill
                    priority
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-white text-xs sm:text-sm">
                    <span className="font-medium tracking-tight">
                      Sempekat Bersama Kita Pasti Bisa
                    </span>
                    <span className="font-mono text-[11px] bg-black/45 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                      PEKPPP {activeYear}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="relative w-full aspect-[16/9] sm:aspect-[21/10] rounded-[14px] border border-[#e4e4e4] dark:border-[#2a2a2a] bg-white dark:bg-[#1c1c1c] flex flex-col justify-between p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#e4e4e4] dark:bg-[#3a3a3a]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#e4e4e4] dark:bg-[#3a3a3a]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#e4e4e4] dark:bg-[#3a3a3a]" />
                    </div>
                    <span className="text-[11px] font-mono text-[#646464] dark:text-[#a3a3a3] bg-[#fafaf9] dark:bg-[#141414] px-3 py-1 rounded-full border border-[#e4e4e4] dark:border-[#303030]">
                      Preview Ilustrasi Layanan
                    </span>
                  </div>
                  <div className="my-auto text-center flex flex-col items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-[#f6f7fe] dark:bg-[#1b1d26] text-[#1433d6] dark:text-[#8ea2ff] flex items-center justify-center">
                      <ImageIcon className="w-7 h-7" />
                    </div>
                    <p className="text-sm font-medium text-[#050505] dark:text-[#f5f5f5]">
                      Sentra Pelayanan Publik Terpadu &amp; Maklumat Standar Pelayanan
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#e4e4e4] dark:border-[#303030] text-xs text-[#646464] dark:text-[#a3a3a3]">
                    <span>Kabupaten Kutai Barat</span>
                    <span className="font-mono">PEKPPP {activeYear}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Integrated 4-Metric Telemetry Strip */}
            <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              <div className="rounded-[15px] bg-[#fafaf9] dark:bg-[#141414] border border-[#e4e4e4] dark:border-[#303030] p-5">
                <div className="font-display text-2xl sm:text-3xl font-normal text-[#050505] dark:text-[#f5f5f5] tracking-tight tabular-nums">
                  6 Aspek
                </div>
                <p className="mt-1 text-xs sm:text-sm text-[#646464] dark:text-[#a3a3a3]">
                  Dimensi Standar Pelayanan
                </p>
              </div>

              <div className="rounded-[15px] bg-[#fafaf9] dark:bg-[#141414] border border-[#e4e4e4] dark:border-[#303030] p-5">
                <div className="font-display text-2xl sm:text-3xl font-normal text-[#050505] dark:text-[#f5f5f5] tracking-tight tabular-nums">
                  {activeIndicatorsDisplay} Butir
                </div>
                <p className="mt-1 text-xs sm:text-sm text-[#646464] dark:text-[#a3a3a3]">
                  Indikator Terbobot Baku
                </p>
              </div>

              <div className="rounded-[15px] bg-[#fafaf9] dark:bg-[#141414] border border-[#e4e4e4] dark:border-[#303030] p-5">
                <div className="font-display text-2xl sm:text-3xl font-normal text-[#050505] dark:text-[#f5f5f5] tracking-tight tabular-nums">
                  {activeUnitsDisplay} Unit
                </div>
                <p className="mt-1 text-xs sm:text-sm text-[#646464] dark:text-[#a3a3a3]">
                  Lokus Layanan Terdaftar
                </p>
              </div>

              <div className="rounded-[15px] bg-[#fafaf9] dark:bg-[#141414] border border-[#e4e4e4] dark:border-[#303030] p-5">
                <div className="font-display text-2xl sm:text-3xl font-normal text-[#050505] dark:text-[#f5f5f5] tracking-tight tabular-nums">
                  75% : 25%
                </div>
                <p className="mt-1 text-xs sm:text-sm text-[#646464] dark:text-[#a3a3a3]">
                  Bobot F-02 &amp; F-03 (IPP)
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2A. Mengenal PEKPPP (SumoPod Asymmetric Split + Cobalt Frame) ── */}
      <section className="w-full pb-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 2xl:px-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#f6f7fe] dark:bg-[#1b1d26] text-[#1433d6] dark:text-[#8ea2ff] text-[13px] font-semibold uppercase tracking-[-0.01em]">
                01 &bull; Kerangka Evaluasi
              </span>

              <h2 className="font-display text-[32px] sm:text-[40px] font-light leading-[1.2] tracking-[-0.03em] text-[#050505] dark:text-[#f5f5f5]">
                Apa itu PEKPPP?
              </h2>

              <p className="text-sm sm:text-base text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                Pemantauan dan Evaluasi Kinerja Penyelenggaraan Pelayanan Publik berdasarkan{' '}
                <strong className="font-semibold text-[#050505] dark:text-[#f5f5f5]">
                  PermenPAN-RB No. 29 Tahun 2022
                </strong>
                .
              </p>

              <p className="text-sm sm:text-base text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                PEKPPP adalah instrumen resmi Kementerian PAN-RB untuk mengukur kepatuhan, kualitas tata kelola, dan efektivitas unit penyelenggara pelayanan publik secara berkala.
              </p>

              <ul className="space-y-2.5 pt-1">
                {[
                  'Memotret standar pelayanan & kompetensi SDM secara objektif',
                  'Menilai sarana prasarana ramah kelompok rentan & keterbukaan SIPP',
                  'Mengukur responsivitas pengaduan serta inovasi pelayanan publik'
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#050505] dark:text-[#e5e5e5]">
                    <CheckCircle2 className="w-4 h-4 text-[#1433d6] dark:text-[#6e87ff] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <Link
                  href="/panduan"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1433d6] dark:text-[#8ea2ff] hover:underline"
                >
                  <span>Pelajari panduan lengkap &amp; bobot penilaian</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-[20px] bg-[#1433d6] dark:bg-[#1a2240] p-4 sm:p-6 overflow-hidden group">
                <div className="relative w-full aspect-[16/10] rounded-[12px] overflow-hidden bg-white dark:bg-[#141414]">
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

      {/* ── 2B. Peran & Kedudukan Portal (SumoPod Contained ZDR-Style Card) ── */}
      <section className="w-full pb-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 2xl:px-0">
          <div className="rounded-[15px] border border-[#e4e4e4] dark:border-[#303030] bg-white dark:bg-[#1c1c1c] p-7 sm:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-5">
                <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[13px] font-semibold uppercase tracking-[-0.01em]">
                  02 &bull; Kedudukan Sistem
                </span>

                <h2 className="font-display text-[32px] sm:text-[40px] font-light leading-[1.2] tracking-[-0.03em] text-[#050505] dark:text-[#f5f5f5]">
                  Apa Peran Website Ini?
                </h2>

                <p className="text-sm sm:text-base text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                  Website ini hadir sebagai solusi atas{' '}
                  <strong className="font-semibold text-[#050505] dark:text-[#f5f5f5]">
                    terfragmentasinya proses
                  </strong>{' '}
                  pada tahun-tahun sebelumnya—menyatukan ruang pengisian evaluasi mandiri, informasi pemenuhan bukti dukung, dan repositori berkas ke dalam satu ekosistem terpadu.
                </p>

                <p className="text-sm sm:text-base text-[#646464] dark:text-[#a3a3a3] leading-relaxed">
                  Berfungsi sebagai ruang pra-evaluasi internal daerah (bukan pengganti portal{' '}
                  <em>evaluasi.menpan.go.id</em>) agar bukti dukung matang sebelum batas sinkronisasi kementerian.
                </p>

                <div className="pt-1">
                  <Link
                    href="/alur-proses"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1433d6] dark:text-[#8ea2ff] hover:underline"
                  >
                    <span>Lihat alur proses dan tahapan asistensi</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="relative w-full aspect-[16/9] rounded-[12px] bg-[#fafaf9] dark:bg-[#141414] border border-[#e4e4e4] dark:border-[#303030] p-4 flex items-center justify-center overflow-hidden">
                  <Image
                    src="/images/landing/peran-website.svg"
                    alt="Diagram Unifikasi: Tiga Sistem Masuk Corong Menjadi Satu Layar Terpadu"
                    fill
                    className="object-contain p-4"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { title: 'Satu Ekosistem', desc: 'F-01, bukti dukung & asistensi terpadu' },
                    { title: 'Living Document', desc: 'Dokumen berkelanjutan tiap periode' },
                    { title: 'Asistensi Dini', desc: 'Verifikasi awal Bagian Organisasi' }
                  ].map((pill) => (
                    <div
                      key={pill.title}
                      className="rounded-[12px] bg-[#fafaf9] dark:bg-[#141414] border border-[#e4e4e4] dark:border-[#303030] p-3.5"
                    >
                      <div className="text-xs font-semibold text-[#050505] dark:text-[#f5f5f5]">
                        {pill.title}
                      </div>
                      <p className="mt-1 text-[11px] text-[#646464] dark:text-[#a3a3a3] leading-snug">
                        {pill.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Apa yang Dinilai? (6 Aspek Grid) ── */}
      <section className="w-full pb-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 2xl:px-0 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-3">
              <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#f6f7fe] dark:bg-[#1b1d26] text-[#1433d6] dark:text-[#8ea2ff] text-[13px] font-semibold uppercase tracking-[-0.01em]">
                03 &bull; Dimensi Penilaian
              </span>
              <h2 className="font-display text-[32px] sm:text-[40px] font-light leading-[1.2] tracking-[-0.03em] text-[#050505] dark:text-[#f5f5f5]">
                Apa yang Dinilai?
              </h2>
              <p className="text-sm sm:text-base text-[#505050] dark:text-[#c4c4c4] max-w-[58ch]">
                6 Aspek standar Kementerian PAN-RB yang menjadi tolok ukur kualitas penyelenggaraan pelayanan publik.
              </p>
            </div>

            <Link
              href="/wiki"
              className="sp-pressable inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#e8ebfd] hover:bg-[#dce1fb] text-[#1433d6] dark:bg-[#262626] dark:hover:bg-[#323232] dark:text-[#f5f5f5] text-sm font-medium shrink-0 self-start sm:self-auto"
            >
              <span>Rincian 6 Aspek &amp; 31 Pertanyaan</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {aspects.map((aspect) => (
              <div
                key={aspect.code}
                className="sp-card rounded-[15px] p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-mono text-xs font-semibold px-2.5 py-1 rounded-full ${aspect.badgeColor}`}>
                      {aspect.code}
                    </span>
                    <span className="font-display text-2xl font-normal text-[#050505] dark:text-[#f5f5f5] tabular-nums">
                      {aspect.weight}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-medium text-[#050505] dark:text-[#f5f5f5] leading-snug">
                    {aspect.name}
                  </h3>

                  <div className="flex flex-wrap gap-1.5">
                    {aspect.chips.map((chip) => (
                      <span
                        key={chip}
                        className="text-xs text-[#505050] dark:text-[#c4c4c4] bg-[#fafaf9] dark:bg-[#141414] border border-[#e4e4e4] dark:border-[#303030] px-2.5 py-1 rounded-full"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#f0f0ef] dark:bg-[#262626] overflow-hidden">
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
      <section className="w-full pb-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 2xl:px-0 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-3">
              <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#f6f7fe] dark:bg-[#1b1d26] text-[#1433d6] dark:text-[#8ea2ff] text-[13px] font-semibold uppercase tracking-[-0.01em]">
                04 &bull; Alur Siklus
              </span>
              <h2 className="font-display text-[32px] sm:text-[40px] font-light leading-[1.2] tracking-[-0.03em] text-[#050505] dark:text-[#f5f5f5]">
                Tahapan Penyelenggaraan Evaluasi
              </h2>
              <p className="text-sm sm:text-base text-[#505050] dark:text-[#c4c4c4] max-w-[58ch]">
                Alur kerja berjenjang dari unit pelayanan hingga penetapan formal kementerian.
              </p>
            </div>

            <Link
              href="/alur-proses"
              className="sp-pressable inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#e8ebfd] hover:bg-[#dce1fb] text-[#1433d6] dark:bg-[#262626] dark:hover:bg-[#323232] dark:text-[#f5f5f5] text-sm font-medium shrink-0 self-start sm:self-auto"
            >
              <span>Buka Diagram Alur Resmi</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {workflowSteps.map((wf) => (
              <div
                key={wf.stepNum}
                className="sp-card rounded-[15px] p-6 sm:p-7 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-[#1433d6] text-white font-mono text-xs font-semibold flex items-center justify-center">
                        0{wf.stepNum}
                      </span>
                      <span className="font-mono text-xs font-medium text-[#1433d6] dark:text-[#8ea2ff] bg-[#f6f7fe] dark:bg-[#1b1d26] px-2.5 py-1 rounded-full">
                        {wf.formCode}
                      </span>
                    </div>
                    <span className="text-xs text-[#646464] dark:text-[#a3a3a3]">
                      {wf.actor}
                    </span>
                  </div>

                  <h3 className="font-display text-xl sm:text-2xl font-normal text-[#050505] dark:text-[#f5f5f5] tracking-[-0.02em]">
                    {wf.title}
                  </h3>

                  <p className="text-sm text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                    {wf.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 5. Pusat Akses & Portal Kerja ── */}
      <section className="w-full pb-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 2xl:px-0 space-y-10">
          <div className="space-y-3">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#f6f7fe] dark:bg-[#1b1d26] text-[#1433d6] dark:text-[#8ea2ff] text-[13px] font-semibold uppercase tracking-[-0.01em]">
              05 &bull; Navigasi Cepat
            </span>
            <h2 className="font-display text-[32px] sm:text-[40px] font-light leading-[1.2] tracking-[-0.03em] text-[#050505] dark:text-[#f5f5f5]">
              Pusat Akses &amp; Portal Kerja
            </h2>
            <p className="text-sm sm:text-base text-[#505050] dark:text-[#c4c4c4]">
              Pilih tautan langsung sesuai peran dan kebutuhan informasi Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
            {/* Featured Portal (6 Cols) */}
            <Link
              href={dashboardLink}
              className="sp-card md:col-span-6 rounded-[15px] p-6 sm:p-7 flex flex-col justify-between gap-6 group"
            >
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-full bg-[#e8ebfd] dark:bg-[#1b1d26] text-[#1433d6] dark:text-[#8ea2ff] flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-5 h-5 text-[#646464] group-hover:text-[#1433d6] dark:group-hover:text-[#8ea2ff] transition-colors" />
              </div>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2.5">
                  <h3 className="font-display text-xl font-normal text-[#050505] dark:text-[#f5f5f5]">
                    Dasbor Kerja Evaluasi
                  </h3>
                  <span className="text-[11px] font-semibold text-[#1433d6] dark:text-[#8ea2ff] bg-[#f6f7fe] dark:bg-[#1b1d26] px-2.5 py-0.5 rounded-full">
                    Pintu Utama
                  </span>
                </div>
                <p className="text-sm text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                  Pengisian instrumen mandiri F-01 untuk lokus perangkat daerah serta telaah verifikasi F-02 bagi Tim Penilai Bagian Organisasi.
                </p>
              </div>
            </Link>

            {/* Secondary Portal 1 (3 Cols) */}
            <Link
              href="/hasil"
              className="sp-card md:col-span-3 rounded-[15px] p-6 sm:p-7 flex flex-col justify-between gap-6 group"
            >
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-5 h-5 text-[#646464] group-hover:text-[#1433d6] dark:group-hover:text-[#8ea2ff] transition-colors" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-xl font-normal text-[#050505] dark:text-[#f5f5f5]">
                  Rekapitulasi IPP
                </h3>
                <p className="text-sm text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                  Publikasi transparan peringkat skor indeks dan predikat mutu seluruh lokus.
                </p>
              </div>
            </Link>

            {/* Secondary Portal 2 (3 Cols) */}
            <Link
              href="/wiki"
              className="sp-card md:col-span-3 rounded-[15px] p-6 sm:p-7 flex flex-col justify-between gap-6 group"
            >
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-full bg-[#f6f7fe] dark:bg-[#1b1d26] text-[#1433d6] dark:text-[#8ea2ff] flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-5 h-5 text-[#646464] group-hover:text-[#1433d6] dark:group-hover:text-[#8ea2ff] transition-colors" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-xl font-normal text-[#050505] dark:text-[#f5f5f5]">
                  Wiki Indikator
                </h3>
                <p className="text-sm text-[#505050] dark:text-[#c4c4c4] leading-relaxed">
                  Panduan 6 aspek evaluasi, bobot instrumen, dan kriteria berkas bukti dukung.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ── 6. Kabar & Publikasi Terbaru ── */}
      {latestArticles.length > 0 && (
        <section className="w-full pb-24">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 2xl:px-0 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-3">
                <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#f6f7fe] dark:bg-[#1b1d26] text-[#1433d6] dark:text-[#8ea2ff] text-[13px] font-semibold uppercase tracking-[-0.01em]">
                  06 &bull; Warta &amp; Sosialisasi
                </span>
                <h2 className="font-display text-[32px] sm:text-[40px] font-light leading-[1.2] tracking-[-0.03em] text-[#050505] dark:text-[#f5f5f5]">
                  Kabar Terkini PEKPPP Kutai Barat
                </h2>
                <p className="text-sm sm:text-base text-[#505050] dark:text-[#c4c4c4]">
                  Ikuti perkembangan evaluasi, sosialisasi bimtek, serta inovasi pelayanan perangkat daerah.
                </p>
              </div>

              <Link
                href="/kabar"
                className="sp-pressable inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#e8ebfd] hover:bg-[#dce1fb] text-[#1433d6] dark:bg-[#262626] dark:hover:bg-[#323232] dark:text-[#f5f5f5] text-sm font-medium shrink-0 self-start sm:self-auto"
              >
                <span>Lihat Semua Artikel</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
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
                    className="sp-card rounded-[15px] overflow-hidden flex flex-col group"
                  >
                    <div className="p-2.5 pb-0">
                      <Link
                        href={`/kabar/${article.slug}`}
                        className="relative aspect-video w-full rounded-[10px] bg-[#fafaf9] dark:bg-[#141414] overflow-hidden block"
                      >
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={article.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#646464]">
                            <Newspaper className="w-10 h-10 stroke-[1.2] opacity-30 text-[#1433d6]" />
                          </div>
                        )}

                        {article.isFeatured && (
                          <div className="absolute top-2.5 right-2.5 z-10 pointer-events-none">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide bg-amber-500 text-white">
                              <Star className="w-3 h-3 fill-white stroke-white" />
                              <span>Sorotan</span>
                            </span>
                          </div>
                        )}
                      </Link>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs text-[#646464] dark:text-[#a3a3a3]">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>
                            {new Intl.DateTimeFormat('id-ID', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric'
                            }).format(new Date(article.publishedAt || article.createdAt))}
                          </span>
                          <span>&bull;</span>
                          <Clock className="w-3.5 h-3.5" />
                          <span>{article.readingTime || 2} min baca</span>
                        </div>

                        <h3 className="text-base font-medium text-[#050505] dark:text-[#f5f5f5] line-clamp-2 leading-snug group-hover:text-[#1433d6] dark:group-hover:text-[#8ea2ff] transition-colors">
                          <Link href={`/kabar/${article.slug}`}>{article.title}</Link>
                        </h3>

                        {article.excerpt && (
                          <p className="text-sm text-[#505050] dark:text-[#c4c4c4] line-clamp-2 leading-relaxed">
                            {article.excerpt}
                          </p>
                        )}
                      </div>

                      <div className="pt-3.5 border-t border-[#e4e4e4] dark:border-[#303030] flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-6 h-6 rounded-full bg-[#e8ebfd] dark:bg-[#1b1d26] text-[#1433d6] dark:text-[#8ea2ff] flex items-center justify-center text-[10px] font-bold shrink-0">
                            {article.authorName.charAt(0)}
                          </div>
                          <span className="text-[#505050] dark:text-[#c4c4c4] truncate">
                            {article.authorName}
                          </span>
                        </div>

                        <Link
                          href={`/kabar/${article.slug}`}
                          className="inline-flex items-center gap-1 text-[#1433d6] dark:text-[#8ea2ff] font-medium hover:underline shrink-0"
                        >
                          <span>Baca</span>
                          <ArrowRight className="w-3.5 h-3.5" />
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

      {/* ── 7. Pre-Footer CTA Banner (SumoPod Signature rounded-[25px] Banner) ── */}
      <section className="w-full pb-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 2xl:px-0">
          <div className="rounded-[25px] bg-[#0b25ae] dark:bg-[#242424] text-white p-8 sm:p-12 lg:p-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-4 max-w-[56ch]">
              <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-white/15 text-white text-xs font-semibold uppercase tracking-wide">
                PEKPPP {activeYear}
              </span>
              <h2 className="font-display text-[30px] sm:text-[38px] font-light leading-[1.18] tracking-[-0.03em] text-white">
                Tingkatkan Kualitas Pelayanan Publik Perangkat Daerah Anda
              </h2>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                Akses portal evaluasi mandiri F-01, pantau kelengkapan bukti dukung, dan persiapkan verifikasi Indeks Pelayanan Publik secara terpadu.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href={dashboardLink}
                className="sp-pressable inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-[#f6f7fe] text-[#0b25ae] text-[15px] font-medium"
              >
                <span>{currentUser ? 'Buka Dasbor Saya' : 'Masuk Portal Evaluasi'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link
                href="/panduan"
                className="sp-pressable inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-white text-[15px] font-medium"
              >
                <span>Pelajari Panduan</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
