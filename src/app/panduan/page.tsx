import React from 'react'
import Link from 'next/link'
import { PageHeader } from '../../components/ui/PageHeader'
import { ArrowRight, FolderOpen } from 'lucide-react'

export const metadata = {
  title: 'Panduan Teknis - PEKPPP.ext',
  description: 'Petunjuk teknis pelaksanaan evaluasi kinerja penyelenggaraan pelayanan publik bagi Tim Evaluator dan Unit Lokus Pelayanan di Kabupaten Kutai Barat.'
}

export default function PanduanPage() {
  const sections = [
    {
      num: '1',
      title: 'Peran & Tanggung Jawab Pengguna',
      items: [
        {
          role: 'Unit Lokus Pelayanan (OPD)',
          desc: 'Mengisi mandiri 31 indikator F-01 beserta bukti dukung digital, sekaligus menghimpun survei kepuasan F-03 hingga kuota terpenuhi.'
        },
        {
          role: 'Tim Evaluator Setdakab',
          desc: 'Memvalidasi keabsahan dokumen, membuka klarifikasi faktual, melakukan uji petik lapangan, dan menetapkan skor sementara daerah.'
        },
        {
          role: 'Biro Organisasi Setda Provinsi',
          desc: 'Menelaah, mengharmonisasi, dan memvalidasi hasil evaluasi sementara dari tingkat kabupaten.'
        },
        {
          role: 'Kementerian PAN-RB',
          desc: 'Mengolah hasil tervalidasi untuk menetapkan nilai akhir IPP 100%, predikat mutu (A/B/C), dan rekomendasi perbaikan resmi.'
        }
      ]
    },
    {
      num: '2',
      title: 'Standar Penyiapan Bukti Dukung',
      items: [
        {
          role: 'Dokumen Resmi (PDF Searchable)',
          desc: 'Unggah SK, standar pelayanan, maklumat, dan laporan dalam format PDF yang jernih dan terbaca. Hindari hasil scan buram atau miring.'
        },
        {
          role: 'Dokumentasi Fasilitas Fisik',
          desc: 'Foto aktual ruang layanan (JPG/PNG/WEBP) yang menampilkan kondisi nyata loket, ruang tunggu, dan fasilitas ramah kelompok rentan.'
        },
        {
          role: 'Penyimpanan Internal Terintegrasi',
          desc: 'Seluruh berkas diunggah langsung ke server internal PEKPPP.ext (bukan tautan cloud eksternal) agar cepat, aman, dan bebas kendala akses.'
        }
      ]
    },
    {
      num: '3',
      title: 'Kebijakan Living Document',
      items: [
        {
          role: 'Fallback Otomatis',
          desc: 'Dokumen regulasi permanen dari periode sebelumnya tetap tersambung sebagai cadangan agar lokus tidak memulai dari nol.'
        },
        {
          role: 'Pemutakhiran Berkas Dinamis',
          desc: 'Dokumen yang terus berkembang (sarpras, Standar Pelayanan, laporan FKP, dan tindak lanjut aduan) wajib dimutakhirkan sesuai kondisi terbaru.'
        }
      ]
    },
    {
      num: '4',
      title: 'Klarifikasi & Uji Petik Lapangan',
      items: [
        {
          role: 'Catatan Telaah Evaluator',
          desc: 'Pantau dasbor secara berkala untuk menindaklanjuti catatan telaah dan permintaan kelengkapan berkas per indikator.'
        },
        {
          role: 'Batas Waktu Perbaikan (Cut-Off)',
          desc: 'Selesaikan seluruh revisi sebelum jadwal penguncian instrumen daerah agar skor dapat diajukan ke validasi provinsi.'
        }
      ]
    }
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 pb-12">
      {/* ── Page Header ── */}
      <PageHeader
        title="Panduan Teknis PEKPPP"
        description="Petunjuk ringkas pelaksanaan evaluasi pelayanan publik bagi Tim Evaluator dan Unit Lokus Kabupaten Kutai Barat."
      />

      {/* ── Banner Pustaka Format & Contoh Berkas ── */}
      <div className="p-4 sm:p-5 rounded-2xl bg-brand-light/60 dark:bg-brand-light border border-brand/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0 border border-brand/20 mt-0.5">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-semibold text-ink">
              Format &amp; Template Dokumen Siap Pakai
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed max-w-2xl">
              Membutuhkan format baku SK Standar Pelayanan, template berita acara FKP, atau formulir isian Word (.docx) &amp; Excel (.xlsx)? Kunjungi Pustaka Contoh Berkas untuk mengunduh template resmi.
            </p>
          </div>
        </div>
        <Link
          href="/contoh-berkas"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-all shrink-0 self-start sm:self-auto shadow-xs">
          <span>Buka Contoh Berkas</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* ── Guidebook Content Sections ── */}
      <div className="space-y-10">
        {sections.map((sec) => (
          <section key={sec.num} className="space-y-4">
            <div className="flex items-center gap-3 border-b border-line pb-3">
              <span className="font-mono text-sm font-bold text-brand bg-brand-light dark:bg-brand/20 px-2.5 py-0.5 rounded-md">
                Bab {sec.num}
              </span>
              <h2 className="text-base sm:text-lg font-semibold text-ink">
                {sec.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-3.5">
              {sec.items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-surface border border-line shadow-2xs space-y-1.5 transition-colors hover:border-brand/40">
                  <h3 className="text-sm font-semibold text-ink">
                    {item.role}
                  </h3>
                  <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* ── Quick Footer Links ── */}
      <div className="p-5 sm:p-6 rounded-xl bg-surface border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-semibold text-brand uppercase tracking-wider">Akses Terkait</div>
          <h4 className="text-sm font-semibold text-ink">Wiki 6 Aspek Indikator &amp; Glosarium</h4>
          <p className="text-xs text-ink-secondary">
            Pelajari definisi teknis, dasar penilaian, dan penjelasan 6 aspek indikator utama dengan 31 pertanyaan evaluasi PEKPPP.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-auto">
          <Link
            href="/wiki"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-medium transition-colors">
            <span>Buka Wiki Indikator</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  )
}
