'use client'

import React, { useEffect, useRef, useState } from 'react'
import { FileText, FileSpreadsheet, FileCode, Image as ImageIcon, File } from 'lucide-react'

const pdfThumbCache = new Map<string, string>()

interface MediaThumbnailProps {
  assetId: string
  fileUrl: string
  fileName: string
  fileType: string
  sourceType?: 'MEDIA_ASSET' | 'EVIDENCE_MASTER'
  compact?: boolean
}

function getPreviewUrl(assetId: string, fileUrl: string, sourceType?: string) {
  if (sourceType === 'EVIDENCE_MASTER') return fileUrl
  return `/api/media/${assetId}/preview`
}

function getExtension(fileName: string, fileType: string): string {
  const match = fileName?.match(/\.([a-z0-9]{2,5})$/i)
  if (match) return match[1].toUpperCase()
  if (fileType === 'PDF') return 'PDF'
  if (fileType === 'IMAGE') return 'IMG'
  if (fileType === 'SPREADSHEET') return 'XLSX'
  return 'DOC'
}

export function MediaThumbnail({
  assetId,
  fileUrl,
  fileName,
  fileType,
  sourceType,
  compact = false
}: MediaThumbnailProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [isVisible, setIsVisible] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)
  const [pdfDataUrl, setPdfDataUrl] = useState<string | null>(
    () => pdfThumbCache.get(assetId) || null
  )
  const [pdfFailed, setPdfFailed] = useState(false)

  const previewUrl = getPreviewUrl(assetId, fileUrl, sourceType)
  const ext = getExtension(fileName, fileType)

  useEffect(() => {
    const el = containerRef.current
    if (!el || isVisible) return
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '120px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [isVisible])

  // Render halaman 1 PDF secara ringan ke canvas kecil (~300px) & cache di memori
  useEffect(() => {
    if (compact || !isVisible || fileType !== 'PDF' || pdfDataUrl || pdfFailed) return
    let cancelled = false

    const renderPdfThumb = async () => {
      try {
        const pdfjsLib: any = await import('pdfjs-dist')
        if (pdfjsLib.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version || '4.8.69'}/build/pdf.worker.min.mjs`
        }

        const loadingTask = pdfjsLib.getDocument({
          url: previewUrl,
          disableAutoFetch: true,
          disableStream: true
        })
        const pdfDoc = await loadingTask.promise
        if (cancelled) {
          pdfDoc.destroy?.()
          return
        }

        const page = await pdfDoc.getPage(1)
        const baseViewport = page.getViewport({ scale: 1 })
        const targetWidth = 300
        const scale = Math.min(1.2, targetWidth / Math.max(baseViewport.width, 1))
        const viewport = page.getViewport({ scale })

        const canvas = document.createElement('canvas')
        canvas.width = Math.round(viewport.width)
        canvas.height = Math.round(viewport.height)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          setPdfFailed(true)
          return
        }

        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        await page.render({ canvasContext: ctx, viewport }).promise
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72)

        pdfDoc.destroy?.()
        if (!cancelled) {
          pdfThumbCache.set(assetId, dataUrl)
          setPdfDataUrl(dataUrl)
        }
      } catch {
        if (!cancelled) setPdfFailed(true)
      }
    }

    renderPdfThumb()
    return () => {
      cancelled = true
    }
  }, [assetId, compact, fileType, isVisible, pdfDataUrl, pdfFailed, previewUrl])

  // Mode mini-thumbnail untuk List View (32x32)
  if (compact) {
    if (fileType === 'IMAGE' && !imgFailed) {
      return (
        <div
          ref={containerRef}
          className="w-8 h-8 rounded-lg overflow-hidden border border-line bg-surface-subtle shrink-0">
          {isVisible && (
            <img
              src={previewUrl}
              alt={fileName}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          )}
        </div>
      )
    }

    const colorCls =
      fileType === 'PDF'
        ? 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800'
        : fileType === 'SPREADSHEET'
          ? 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800'
          : fileType === 'IMAGE'
            ? 'bg-sky-50 text-sky-600 border-sky-200 dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-800'
            : 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800'

    const Icon =
      fileType === 'PDF'
        ? FileText
        : fileType === 'SPREADSHEET'
          ? FileSpreadsheet
          : fileType === 'IMAGE'
            ? ImageIcon
            : FileCode

    return (
      <div
        ref={containerRef}
        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${colorCls}`}>
        <Icon className="w-4 h-4" />
      </div>
    )
  }

  // Mode Grid Thumbnail ala Google Drive (aspect-video / h-32)
  if (fileType === 'IMAGE' && !imgFailed) {
    return (
      <div
        ref={containerRef}
        className="w-full h-32 rounded-xl overflow-hidden bg-surface-subtle border border-line/70 flex items-center justify-center relative">
        {isVisible ? (
          <img
            src={previewUrl}
            alt={fileName}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-full animate-pulse bg-surface-subtle" />
        )}
      </div>
    )
  }

  if (fileType === 'PDF' && pdfDataUrl) {
    return (
      <div
        ref={containerRef}
        className="w-full h-32 rounded-xl overflow-hidden bg-white border border-line/70 flex items-start justify-center relative">
        <img
          src={pdfDataUrl}
          alt={fileName}
          className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-200"
        />
      </div>
    )
  }

  // Fallback visual dokumen bergaya kertas mini (PDF loading/fallback, DOCX, XLSX, dll.)
  const theme =
    fileType === 'PDF'
      ? {
          bg: 'bg-rose-50/70 dark:bg-rose-950/25',
          accent: 'bg-rose-500',
          badge: 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
          Icon: FileText
        }
      : fileType === 'SPREADSHEET'
        ? {
            bg: 'bg-emerald-50/70 dark:bg-emerald-950/25',
            accent: 'bg-emerald-500',
            badge: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
            Icon: FileSpreadsheet
          }
        : fileType === 'IMAGE'
          ? {
              bg: 'bg-sky-50/70 dark:bg-sky-950/25',
              accent: 'bg-sky-500',
              badge: 'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
              Icon: ImageIcon
            }
          : {
              bg: 'bg-blue-50/70 dark:bg-blue-950/25',
              accent: 'bg-blue-500',
              badge: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
              Icon: File
            }

  const DocIcon = theme.Icon

  return (
    <div
      ref={containerRef}
      className={`w-full h-32 rounded-xl overflow-hidden border border-line/70 ${theme.bg} flex items-center justify-center p-3 relative`}>
      <div className="w-24 h-24 rounded-lg bg-surface border border-line/80 shadow-xs p-2.5 flex flex-col justify-between group-hover:scale-[1.03] transition-transform duration-200">
        <div className="space-y-1.5">
          <div className={`w-8 h-1.5 rounded-full ${theme.accent} opacity-80`} />
          <div className="w-full h-1 rounded-full bg-line/80" />
          <div className="w-4/5 h-1 rounded-full bg-line/60" />
          <div className="w-3/5 h-1 rounded-full bg-line/50" />
        </div>
        <div className="flex items-center justify-between pt-1">
          <DocIcon className="w-3.5 h-3.5 text-ink-muted" />
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-bold font-mono border ${theme.badge}`}>
            {ext}
          </span>
        </div>
      </div>
    </div>
  )
}
