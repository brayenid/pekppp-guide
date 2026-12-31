// src/app/api/evidence/master-upload/import-gdrive/route.ts
// Endpoint Impor Berkas dari Tautan Google Drive ke Storage (R2 / Lokal) Master Bukti Dukung Unit

import { NextRequest, NextResponse } from 'next/server'
import { db } from '../../../../../services/db'
import { StorageService } from '../../../../../services/storage-service'
import { EvidenceMasterService } from '../../../../../services/evidence-master-service'
import { getRuleForSlot } from '../../../../../services/system-setting-service'
import {
  normalizeAspectCode,
  extractAttachments,
  EvidenceAttachmentItem
} from '../../../../../core/domain/evidence-slots-preset'

interface ParsedDriveLink {
  fileId: string
  downloadUrl: string
  fallbackUrl?: string
  defaultExt?: string
}

function parseGoogleDriveUrl(rawUrl: string): ParsedDriveLink | null {
  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }

  const host = parsed.hostname.toLowerCase()
  const path = parsed.pathname

  // Google Docs / Sheets / Slides -> export sebagai PDF
  if (host === 'docs.google.com') {
    const docMatch = path.match(/\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]{10,})/)
    if (docMatch) {
      const kind = docMatch[1]
      const fileId = docMatch[2]
      return {
        fileId,
        downloadUrl: `https://docs.google.com/${kind}/d/${fileId}/export?format=pdf`,
        defaultExt: 'pdf'
      }
    }
  }

  // Google Drive standard links
  if (
    host === 'drive.google.com' ||
    host === 'drive.usercontent.google.com'
  ) {
    // /file/d/{id}/view atau /file/d/{id}/preview
    const filePathMatch = path.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/)
    if (filePathMatch) {
      const fileId = filePathMatch[1]
      return {
        fileId,
        downloadUrl: `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`,
        fallbackUrl: `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`
      }
    }

    // ?id={id} (open?id=, uc?id=, download?id=)
    const idParam = parsed.searchParams.get('id')
    if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) {
      return {
        fileId: idParam,
        downloadUrl: `https://drive.usercontent.google.com/download?id=${idParam}&export=download&confirm=t`,
        fallbackUrl: `https://drive.google.com/uc?export=download&id=${idParam}&confirm=t`
      }
    }
  }

  return null
}

function extractFileNameFromDisposition(header: string | null): string | null {
  if (!header) return null

  // Prioritaskan filename*=UTF-8''...
  const utf8Match = header.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)
  if (utf8Match && utf8Match[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^["']|["']$/g, ''))
    } catch {
      return utf8Match[1].trim().replace(/^["']|["']$/g, '')
    }
  }

  const asciiMatch = header.match(/filename\s*=\s*"?([^";]+)"?/i)
  if (asciiMatch && asciiMatch[1]) {
    return asciiMatch[1].trim()
  }

  return null
}

function guessExtensionFromMime(mimeType: string): string {
  const mime = mimeType.toLowerCase().split(';')[0].trim()
  if (mime === 'application/pdf') return 'pdf'
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'jpg'
  if (mime === 'image/png') return 'png'
  if (mime === 'image/webp') return 'webp'
  if (mime === 'image/gif') return 'gif'
  if (mime === 'image/bmp') return 'bmp'
  if (
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx'
  }
  if (mime === 'application/msword') return 'doc'
  return ''
}

function detectMimeFromBuffer(buffer: Buffer, fallbackMime: string): string {
  if (buffer.length >= 4) {
    // %PDF
    if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
      return 'application/pdf'
    }
    // PNG
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      return 'image/png'
    }
    // JPEG
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg'
    }
    // WEBP (RIFF....WEBP)
    if (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'image/webp'
    }
    // ZIP/DOCX (PK..)
    if (buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) {
      if (fallbackMime.includes('word') || fallbackMime.includes('officedocument')) {
        return fallbackMime
      }
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    }
  }
  return fallbackMime
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const unitId: string = body.unitId || ''
    const rawAspectCode: string = body.aspectCode || ''
    const slotKey: string = body.slotKey || ''
    const title: string = body.title || 'Dokumen Bukti Dukung'
    const uploaderName: string = body.uploaderName || 'Admin OPD'
    const note: string = body.note || ''
    const customFileName: string = (body.customFileName || '').trim()

    const rawUrls: string[] = Array.isArray(body.driveUrls)
      ? body.driveUrls.map((u: unknown) => String(u || '').trim()).filter(Boolean)
      : typeof body.driveUrl === 'string' && body.driveUrl.trim()
        ? [body.driveUrl.trim()]
        : []

    const aspectCode = normalizeAspectCode(rawAspectCode)

    if (!unitId || !aspectCode || !slotKey || rawUrls.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Parameter unitId, aspectCode, slotKey, dan tautan Google Drive wajib disertakan.'
        },
        { status: 400 }
      )
    }

    const activePeriod = await db.evaluationPeriod.findFirst({
      where: { isOpen: true },
      select: { year: true }
    })
    const sourceYear = activePeriod?.year || new Date().getFullYear()

    const existing = await db.unitEvidenceMaster.findUnique({
      where: {
        unitId_aspectCode_slotKey: {
          unitId,
          aspectCode,
          slotKey
        }
      }
    })

    const existingAttachments = extractAttachments(existing)
    const rule = await getRuleForSlot(slotKey)

    if (existingAttachments.length + rawUrls.length > rule.maxTotalFiles) {
      return NextResponse.json(
        {
          success: false,
          error: `Batas kuota terlampaui! Maksimal ${rule.maxTotalFiles} berkas untuk slot "${title}". Saat ini sudah ada ${existingAttachments.length} berkas.`
        },
        { status: 400 }
      )
    }

    const newAttachments: EvidenceAttachmentItem[] = [...existingAttachments]
    const newActivities: any[] = []
    const importedFiles: Array<{
      fileName: string
      fileSize: number
      fileType: string
      storageProvider: string
    }> = []

    for (let i = 0; i < rawUrls.length; i++) {
      const rawUrl = rawUrls[i]
      const parsed = parseGoogleDriveUrl(rawUrl)
      if (!parsed) {
        return NextResponse.json(
          {
            success: false,
            error: `Tautan Google Drive tidak valid: "${rawUrl}". Pastikan menggunakan link berkas Google Drive / Google Docs yang benar.`
          },
          { status: 400 }
        )
      }

      let response = await fetch(parsed.downloadUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; PEKPPP-EvidenceImporter/1.0)'
        }
      })

      if (!response.ok && parsed.fallbackUrl) {
        response = await fetch(parsed.fallbackUrl, {
          method: 'GET',
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; PEKPPP-EvidenceImporter/1.0)'
          }
        })
      }

      if (!response.ok) {
        return NextResponse.json(
          {
            success: false,
            error: `Gagal mengunduh berkas dari Google Drive (HTTP ${response.status}). Pastikan tautan aktif dan izin berbagi diatur ke "Siapa saja yang memiliki link" (Anyone with the link).`
          },
          { status: 400 }
        )
      }

      const rawContentType = (response.headers.get('content-type') || '').toLowerCase()
      if (rawContentType.includes('text/html')) {
        return NextResponse.json(
          {
            success: false,
            error:
              'Berkas Google Drive tidak dapat diunduh langsung (kemungkinan bersifat privat / memerlukan login atau berupa folder). Pastikan berkas tunggal dan izin berbagi diatur ke "Siapa saja yang memiliki link".'
          },
          { status: 400 }
        )
      }

      const arrayBuffer = await response.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)

      if (buffer.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: 'Berkas yang ditarik dari Google Drive kosong (0 byte).'
          },
          { status: 400 }
        )
      }

      const detectedMime = detectMimeFromBuffer(
        buffer,
        rawContentType.split(';')[0].trim() || 'application/octet-stream'
      )

      let fileName =
        (rawUrls.length === 1 && customFileName ? customFileName : null) ||
        extractFileNameFromDisposition(response.headers.get('content-disposition')) ||
        `gdrive_${parsed.fileId.slice(0, 10)}`

      const guessedExt = parsed.defaultExt || guessExtensionFromMime(detectedMime)
      if (guessedExt && !/\.[a-z0-9]{2,5}$/i.test(fileName)) {
        fileName = `${fileName}.${guessedExt}`
      }

      const isImg =
        detectedMime.startsWith('image/') ||
        /\.(jpe?g|png|webp|gif|bmp)$/i.test(fileName)
      const isDoc =
        detectedMime === 'application/pdf' ||
        detectedMime.includes('word') ||
        detectedMime.includes('officedocument') ||
        /\.(pdf|docx?)$/i.test(fileName)

      if (rule.allowedDocumentType === 'PDF_ONLY' && isImg) {
        return NextResponse.json(
          {
            success: false,
            error: `Slot "${title}" hanya menerima dokumen resmi PDF/Word. Berkas foto "${fileName}" dari Google Drive ditolak.`
          },
          { status: 400 }
        )
      }

      if (rule.allowedDocumentType === 'IMAGE_ONLY' && !isImg) {
        return NextResponse.json(
          {
            success: false,
            error: `Slot "${title}" khusus untuk dokumentasi foto/gambar. Berkas "${fileName}" dari Google Drive ditolak.`
          },
          { status: 400 }
        )
      }

      if (!isImg && !isDoc) {
        return NextResponse.json(
          {
            success: false,
            error: `Format berkas "${fileName}" (${detectedMime}) tidak didukung. Format yang diizinkan: PDF, DOCX, JPG, PNG, WEBP.`
          },
          { status: 400 }
        )
      }

      const allowedLimitMb = isImg
        ? (rule.maxImageSizeMb ?? rule.maxFileSizeMb ?? 3)
        : (rule.maxPdfSizeMb ?? rule.maxFileSizeMb ?? 20)
      const maxSizeBytes = allowedLimitMb * 1024 * 1024

      if (buffer.length > maxSizeBytes) {
        const actualMb = (buffer.length / (1024 * 1024)).toFixed(1)
        return NextResponse.json(
          {
            success: false,
            error: `Ukuran berkas "${fileName}" (${actualMb} MB) melebihi batas maksimal ${allowedLimitMb} MB untuk slot ini.`
          },
          { status: 413 }
        )
      }

      const uploadResult = await StorageService.uploadFile({
        buffer,
        fileName,
        mimeType: detectedMime,
        unitId,
        aspectCode,
        slotKey
      })

      if (!uploadResult.success) {
        return NextResponse.json(
          {
            success: false,
            error: uploadResult.error || `Gagal menyimpan berkas "${fileName}" ke penyimpanan.`
          },
          { status: 500 }
        )
      }

      const attachmentId = `att_${Date.now()}_${Math.random().toString(36).substring(7)}`
      newAttachments.push({
        id: attachmentId,
        fileUrl: uploadResult.fileUrl,
        fileName: uploadResult.fileName,
        fileSize: uploadResult.fileSize,
        fileType: uploadResult.fileType,
        storageProvider: uploadResult.provider,
        uploadedAt: new Date().toISOString(),
        uploaderName,
        version: 1,
        versions: []
      })

      newActivities.push({
        id: `act_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        timestamp: new Date().toISOString(),
        action: 'UPLOAD',
        actorName: uploaderName,
        fileName: uploadResult.fileName,
        fileUrl: uploadResult.fileUrl,
        previousUrl: null,
        note: note || `Mengimpor berkas dari Google Drive ke Master: ${uploadResult.fileName}`
      })

      importedFiles.push({
        fileName: uploadResult.fileName,
        fileSize: uploadResult.fileSize,
        fileType: uploadResult.fileType,
        storageProvider: uploadResult.provider
      })
    }

    const latestAttachment = newAttachments[newAttachments.length - 1]
    const existingHistory = (Array.isArray(existing?.history) ? existing!.history : []) as any[]
    const updatedHistory = [...newActivities, ...existingHistory]

    const masterRecord = await db.unitEvidenceMaster.upsert({
      where: {
        unitId_aspectCode_slotKey: {
          unitId,
          aspectCode,
          slotKey
        }
      },
      update: {
        title: existing?.title || title,
        fileUrl: latestAttachment.fileUrl,
        fileName: latestAttachment.fileName,
        fileSize: latestAttachment.fileSize,
        fileType: latestAttachment.fileType,
        storageProvider: latestAttachment.storageProvider,
        uploaderName,
        lastSourceYear: sourceYear,
        attachments: newAttachments as any,
        history: updatedHistory as any
      },
      create: {
        unitId,
        aspectCode,
        slotKey,
        title,
        fileUrl: latestAttachment.fileUrl,
        fileName: latestAttachment.fileName,
        fileSize: latestAttachment.fileSize,
        fileType: latestAttachment.fileType,
        storageProvider: latestAttachment.storageProvider,
        uploaderName,
        lastSourceYear: sourceYear,
        attachments: newAttachments as any,
        history: updatedHistory as any
      }
    })

    await EvidenceMasterService.syncMasterToActivePeriodEvaluation(
      unitId,
      aspectCode,
      slotKey
    )

    return NextResponse.json({
      success: true,
      masterRecord,
      importedFiles
    })
  } catch (error: any) {
    console.error('[API Master Upload Import GDrive Error]:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Gagal mengimpor berkas dari Google Drive.'
      },
      { status: 500 }
    )
  }
}
