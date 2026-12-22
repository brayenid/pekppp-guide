// src/components/FileCompressorModal.tsx
'use client'

import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  Minimize2,
  X,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Sparkles,
  ArrowRight
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from './ui/Button'
import {
  COMPRESSION_PRESETS,
  CompressionPresetKey,
  CompressProgress,
  compressImageBlob,
  compressPdfBlob
} from '../lib/file-compressor'
import { tryDirectUploadToR2 } from '../lib/direct-upload-client'

export interface CompressibleFileTarget {
  id: string
  title: string
  fileName: string
  fileUrl: string
  fileType: string
  fileSize?: number | null
  sourceLabel?: string
  sourceType?: 'MEDIA_ASSET' | 'EVIDENCE_MASTER'
  evidenceRef?: {
    masterId: string
    unitId: string
    unitName: string
    aspectCode: string
    slotKey: string
    attachmentId: string
  }
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let idx = 0
  while (size >= 1024 && idx < units.length - 1) {
    size /= 1024
    idx++
  }
  return `${size.toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`
}

export function FileCompressorModal({
  target,
  onClose,
  onCompressed
}: {
  target: CompressibleFileTarget | null
  onClose: () => void
  onCompressed: (result: {
    id: string
    newFileUrl: string
    newFileName: string
    newFileSize: number
    oldFileSize: number
  }) => void
}) {
  const [mounted, setMounted] = useState(false)
  const [preset, setPreset] = useState<CompressionPresetKey>('BALANCED')
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState<CompressProgress | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [summary, setSummary] = useState<{
    originalSize: number
    compressedSize: number
    savingsPercent: number
  } | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (target) {
      setPreset('BALANCED')
      setIsProcessing(false)
      setProgress(null)
      setErrorMsg(null)
      setSummary(null)
    }
  }, [target])

  if (!mounted || !target) return null

  const isPdf = target.fileType === 'PDF' || target.fileName.toLowerCase().endsWith('.pdf')
  const isImage =
    target.fileType === 'IMAGE' || /\.(jpe?g|png|webp|bmp)$/i.test(target.fileName)
  const isSupported = isPdf || isImage

  const selectedPresetCfg = COMPRESSION_PRESETS[preset]
  const origSize = target.fileSize || 0
  const estimatedNewSize = Math.round(origSize * selectedPresetCfg.estimatedRatio)

  async function handleStartCompress() {
    if (!target || !isSupported) return
    setIsProcessing(true)
    setErrorMsg(null)
    setSummary(null)

    try {
      setProgress({ stage: 'FETCHING', percent: 10, detail: 'Mengunduh berkas asli untuk diproses...' })

      // Gunakan proxy jika URL eksternal agar bebas CORS
      const fetchUrl =
        target.fileUrl.startsWith('http://') || target.fileUrl.startsWith('https://')
          ? `/api/evidence/proxy?url=${encodeURIComponent(target.fileUrl)}`
          : target.fileUrl

      const fileRes = await fetch(fetchUrl)
      if (!fileRes.ok) {
        throw new Error(`Gagal mengambil berkas asli (HTTP ${fileRes.status}).`)
      }

      const sourceBlob = await fileRes.blob()

      const compressed = isPdf
        ? await compressPdfBlob(sourceBlob, target.fileName, preset, setProgress)
        : await compressImageBlob(sourceBlob, target.fileName, preset, setProgress)

      if (compressed.compressedSize >= sourceBlob.size) {
        setProgress({ stage: 'DONE', percent: 100, detail: 'Berkas sudah optimal.' })
        setSummary({
          originalSize: sourceBlob.size,
          compressedSize: sourceBlob.size,
          savingsPercent: 0
        })
        toast.info('Berkas ini sudah optimal dan tidak dapat diperkecil lagi pada preset ini.')
        setIsProcessing(false)
        return
      }

      setProgress({ stage: 'UPLOADING', percent: 94, detail: 'Mengunggah berkas terkompresi...' })

      // Coba Direct Upload ke R2 terlebih dahulu (bebas limit 413), fallback ke server jika R2 nonaktif
      const directRes = await tryDirectUploadToR2(compressed.blob, {
        fileName: compressed.fileName,
        mimeType: compressed.mimeType,
        unitId: target.evidenceRef?.unitId || 'media-library',
        aspectCode: target.evidenceRef?.aspectCode || 'MEDIA',
        slotKey: target.evidenceRef?.slotKey || 'compressed'
      })

      let saveRes: Response
      if (directRes) {
        saveRes = await fetch('/api/admin/media/compress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sourceType: target.sourceType || 'MEDIA_ASSET',
            assetId: target.id,
            masterId: target.evidenceRef?.masterId || '',
            attachmentId: target.evidenceRef?.attachmentId || '',
            directFileUrl: directRes.fileUrl,
            directFileName: directRes.fileName,
            directFileSize: directRes.fileSize,
            directFileType: directRes.fileType,
            directMimeType: directRes.mimeType
          })
        })
      } else {
        const form = new FormData()
        form.append('file', compressed.blob, compressed.fileName)
        form.append('sourceType', target.sourceType || 'MEDIA_ASSET')
        form.append('assetId', target.id)
        if (target.evidenceRef) {
          form.append('masterId', target.evidenceRef.masterId)
          form.append('attachmentId', target.evidenceRef.attachmentId)
        }
        saveRes = await fetch('/api/admin/media/compress', {
          method: 'POST',
          body: form
        })
      }
      const saveData = await saveRes.json().catch(() => ({}))

      if (!saveRes.ok || !saveData.success) {
        throw new Error(saveData.error || `Gagal menyimpan hasil kompresi (HTTP ${saveRes.status}).`)
      }

      setProgress({ stage: 'DONE', percent: 100, detail: 'Kompresi berhasil disimpan!' })
      setSummary({
        originalSize: sourceBlob.size,
        compressedSize: saveData.newFileSize,
        savingsPercent: compressed.savingsPercent
      })

      toast.success(`Berkas berhasil dikompresi! Hemat ${compressed.savingsPercent}% ruang penyimpanan.`)
      onCompressed({
        id: target.id,
        newFileUrl: saveData.newFileUrl,
        newFileName: saveData.newFileName,
        newFileSize: saveData.newFileSize,
        oldFileSize: sourceBlob.size
      })
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat mengompres berkas.')
      toast.error(err.message || 'Kompresi gagal.')
    } finally {
      setIsProcessing(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-surface border border-line shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 bg-surface-subtle/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
              <Minimize2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink">Kompresi Berkas</h3>
              <p className="text-[11px] text-ink-muted">
                Perkecil ukuran berkas untuk hemat penyimpanan &amp; akses lebih cepat
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle disabled:opacity-40">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Info Sebelum Kompres */}
          <div className="p-3.5 rounded-xl bg-surface-subtle/60 border border-line space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="mt-0.5 text-brand shrink-0">
                  {isPdf ? <FileText className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-ink truncate" title={target.fileName}>
                    {target.fileName}
                  </div>
                  {target.sourceLabel && (
                    <div className="text-[11px] text-ink-muted truncate">{target.sourceLabel}</div>
                  )}
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-ink shrink-0">
                {formatBytes(origSize)}
              </span>
            </div>
          </div>

          {!isSupported ? (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Kompresi otomatis saat ini mendukung berkas <strong>PDF</strong> dan <strong>Gambar (JPG, PNG, WEBP)</strong>.
              </span>
            </div>
          ) : (
            <>
              {/* Pilihan Efektivitas Kompresi */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-ink flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-brand" />
                  Pilih Tingkat Efektivitas Kompresi
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {(Object.keys(COMPRESSION_PRESETS) as CompressionPresetKey[]).map((key) => {
                    const cfg = COMPRESSION_PRESETS[key]
                    const active = preset === key
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isProcessing}
                        onClick={() => setPreset(key)}
                        className={`w-full text-left p-3 rounded-xl border transition-all ${
                          active
                            ? 'border-brand bg-brand/5 ring-1 ring-brand/30'
                            : 'border-line bg-surface hover:bg-surface-subtle/50'
                        }`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-ink">{cfg.label}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-subtle border border-line text-ink-muted">
                            {cfg.targetSavingsText}
                          </span>
                        </div>
                        <p className="text-[11px] text-ink-muted mt-0.5">{cfg.subtitle}</p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Estimasi Tujuan Kompresi */}
              {origSize > 0 && !summary && (
                <div className="px-3.5 py-2.5 rounded-xl bg-surface-subtle/40 border border-line flex items-center justify-between text-xs">
                  <span className="text-ink-muted">Estimasi ukuran setelah kompres:</span>
                  <div className="flex items-center gap-1.5 font-mono font-semibold">
                    <span className="text-ink-muted line-through">{formatBytes(origSize)}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-brand" />
                    <span className="text-emerald-600 dark:text-emerald-400">
                      ~{formatBytes(estimatedNewSize)}
                    </span>
                  </div>
                </div>
              )}

              {/* Progress Bar */}
              {isProcessing && progress && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-ink-muted">
                    <span className="flex items-center gap-1.5">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-brand" />
                      {progress.detail}
                    </span>
                    <span className="font-mono font-semibold">{progress.percent}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-subtle overflow-hidden">
                    <div
                      className="h-full bg-brand transition-all duration-300"
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Error */}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Hasil Kompresi */}
              {summary && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {summary.savingsPercent > 0
                        ? `Berhasil menghemat ${summary.savingsPercent}% ukuran berkas!`
                        : 'Berkas sudah berada pada ukuran optimal.'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono text-ink">
                    <span>{formatBytes(summary.originalSize)}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {formatBytes(summary.compressedSize)}
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-line bg-surface-subtle/30 flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isProcessing}>
            {summary ? 'Tutup' : 'Batal'}
          </Button>
          {isSupported && !summary && (
            <Button
              variant="brand"
              size="sm"
              onClick={handleStartCompress}
              disabled={isProcessing}
              leftIcon={
                isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Minimize2 className="w-3.5 h-3.5" />
              }>
              {isProcessing ? 'Mengompres...' : 'Mulai Kompres'}
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
