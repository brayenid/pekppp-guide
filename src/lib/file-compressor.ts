// src/lib/file-compressor.ts
// Service kompresi berkas (Gambar & PDF) berbasis browser untuk efisiensi penyimpanan & akses cepat

import { PDFDocument } from 'pdf-lib'

export type CompressionPresetKey = 'LIGHT' | 'BALANCED' | 'MAXIMUM'

export interface CompressionPresetConfig {
  key: CompressionPresetKey
  label: string
  subtitle: string
  targetSavingsText: string
  estimatedRatio: number // estimasi sisa ukuran (misal 0.55 = hemat ~45%)
  imageQuality: number
  imageMaxDimension: number
  pdfScale: number
  pdfJpegQuality: number
}

export const COMPRESSION_PRESETS: Record<CompressionPresetKey, CompressionPresetConfig> = {
  LIGHT: {
    key: 'LIGHT',
    label: 'Ringan (Kualitas Tinggi)',
    subtitle: 'Menjaga detail tajam untuk dokumen cetak & foto resmi',
    targetSavingsText: 'Estimasi hemat 20% – 35%',
    estimatedRatio: 0.72,
    imageQuality: 0.84,
    imageMaxDimension: 2200,
    pdfScale: 1.5,
    pdfJpegQuality: 0.82
  },
  BALANCED: {
    key: 'BALANCED',
    label: 'Seimbang (Rekomendasi)',
    subtitle: 'Optimal untuk pratinjau cepat, teks tetap jelas terbaca',
    targetSavingsText: 'Estimasi hemat 40% – 60%',
    estimatedRatio: 0.5,
    imageQuality: 0.7,
    imageMaxDimension: 1600,
    pdfScale: 1.25,
    pdfJpegQuality: 0.68
  },
  MAXIMUM: {
    key: 'MAXIMUM',
    label: 'Maksimal (Hemat Ruang)',
    subtitle: 'Prioritas ukuran terkecil untuk arsip jangka panjang',
    targetSavingsText: 'Estimasi hemat 60% – 80%',
    estimatedRatio: 0.3,
    imageQuality: 0.52,
    imageMaxDimension: 1200,
    pdfScale: 1.0,
    pdfJpegQuality: 0.52
  }
}

export interface CompressProgress {
  stage: 'FETCHING' | 'COMPRESSING' | 'UPLOADING' | 'DONE'
  percent: number
  detail: string
}

export interface CompressFileResult {
  blob: Blob
  fileName: string
  mimeType: string
  originalSize: number
  compressedSize: number
  savingsPercent: number
}

/**
 * Mengompres berkas gambar (JPG, PNG, WEBP) menggunakan Canvas API.
 */
export async function compressImageBlob(
  sourceBlob: Blob,
  fileName: string,
  presetKey: CompressionPresetKey,
  onProgress?: (p: CompressProgress) => void
): Promise<CompressFileResult> {
  const preset = COMPRESSION_PRESETS[presetKey]
  onProgress?.({ stage: 'COMPRESSING', percent: 35, detail: 'Memproses dimensi & kualitas gambar...' })

  const bitmap = await createImageBitmap(sourceBlob)
  let { width, height } = bitmap

  if (width > preset.imageMaxDimension || height > preset.imageMaxDimension) {
    const ratio = Math.min(preset.imageMaxDimension / width, preset.imageMaxDimension / height)
    width = Math.max(1, Math.round(width * ratio))
    height = Math.max(1, Math.round(height * ratio))
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas context tidak tersedia di browser.')

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  onProgress?.({ stage: 'COMPRESSING', percent: 75, detail: 'Menyusun ulang berkas gambar...' })

  const targetMime = 'image/webp'
  const outBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Gagal menghasilkan berkas gambar terkompresi.'))),
      targetMime,
      preset.imageQuality
    )
  })

  const baseName = fileName.replace(/\.[^.]+$/, '')
  const finalBlob = outBlob.size < sourceBlob.size ? outBlob : sourceBlob
  const finalName = outBlob.size < sourceBlob.size ? `${baseName}.webp` : fileName
  const finalMime = outBlob.size < sourceBlob.size ? targetMime : sourceBlob.type || 'image/jpeg'
  const savingsPercent =
    sourceBlob.size > 0 ? Math.max(0, Math.round(((sourceBlob.size - finalBlob.size) / sourceBlob.size) * 100)) : 0

  return {
    blob: finalBlob,
    fileName: finalName,
    mimeType: finalMime,
    originalSize: sourceBlob.size,
    compressedSize: finalBlob.size,
    savingsPercent
  }
}

/**
 * Mengompres berkas PDF menggunakan pdfjs-dist (render halaman ke JPEG terkompresi) + pdf-lib.
 */
export async function compressPdfBlob(
  sourceBlob: Blob,
  fileName: string,
  presetKey: CompressionPresetKey,
  onProgress?: (p: CompressProgress) => void
): Promise<CompressFileResult> {
  const preset = COMPRESSION_PRESETS[presetKey]
  const arrayBuffer = await sourceBlob.arrayBuffer()

  onProgress?.({ stage: 'COMPRESSING', percent: 15, detail: 'Membaca struktur halaman PDF...' })

  const pdfjsLib = await import('pdfjs-dist')
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`
  }

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) })
  const srcPdf = await loadingTask.promise
  const totalPages = srcPdf.numPages

  const newPdf = await PDFDocument.create()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas context tidak tersedia untuk kompresi PDF.')

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const pct = 15 + Math.round((pageNum / totalPages) * 70)
    onProgress?.({
      stage: 'COMPRESSING',
      percent: pct,
      detail: `Mengompres halaman ${pageNum} dari ${totalPages}...`
    })

    const page = await srcPdf.getPage(pageNum)
    const viewport = page.getViewport({ scale: preset.pdfScale })
    canvas.width = Math.max(1, Math.round(viewport.width))
    canvas.height = Math.max(1, Math.round(viewport.height))

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    await page.render({ canvasContext: ctx, viewport }).promise

    const jpegDataUrl = canvas.toDataURL('image/jpeg', preset.pdfJpegQuality)
    const jpegBytes = await fetch(jpegDataUrl).then((r) => r.arrayBuffer())
    const embeddedImg = await newPdf.embedJpg(jpegBytes)

    // Pertahankan ukuran halaman asli dalam poin PDF
    const origViewport = page.getViewport({ scale: 1.0 })
    const newPage = newPdf.addPage([origViewport.width, origViewport.height])
    newPage.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: origViewport.width,
      height: origViewport.height
    })
  }

  onProgress?.({ stage: 'COMPRESSING', percent: 90, detail: 'Menyimpan dokumen PDF terkompresi...' })

  const pdfBytes = await newPdf.save({ useObjectStreams: true })
  const outBlob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' })

  const finalBlob = outBlob.size < sourceBlob.size ? outBlob : sourceBlob
  const savingsPercent =
    sourceBlob.size > 0 ? Math.max(0, Math.round(((sourceBlob.size - finalBlob.size) / sourceBlob.size) * 100)) : 0

  return {
    blob: finalBlob,
    fileName,
    mimeType: 'application/pdf',
    originalSize: sourceBlob.size,
    compressedSize: finalBlob.size,
    savingsPercent
  }
}
