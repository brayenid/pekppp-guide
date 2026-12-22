// src/app/api/evidence/upload/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db } from '../../../../services/db'
import { StorageService } from '../../../../services/storage-service'
import { EvidenceMasterService } from '../../../../services/evidence-master-service'
import { getRuleForSlot } from '../../../../services/system-setting-service'
import {
  normalizeAspectCode,
  extractAttachments,
  EvidenceAttachmentItem
} from '../../../../core/domain/evidence-slots-preset'

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || ''
    let evaluationId = ''
    let rawAspectCode = ''
    let slotKey = ''
    let title = 'Dokumen Bukti Dukung'
    let unitId = 'unit_shared'
    let uploaderName = 'Admin OPD'
    let note: string | undefined = undefined
    let files: File[] = []
    let directFiles: Array<{
      fileUrl: string
      fileName: string
      fileSize: number
      fileType: 'PDF' | 'IMAGE' | 'DOCUMENT' | 'LINK'
      mimeType?: string
    }> = []

    if (contentType.includes('application/json')) {
      const body = await req.json()
      evaluationId = body.evaluationId || ''
      rawAspectCode = body.aspectCode || ''
      slotKey = body.slotKey || ''
      title = body.title || 'Dokumen Bukti Dukung'
      unitId = body.unitId || 'unit_shared'
      uploaderName = body.uploaderName || 'Admin OPD'
      note = body.note || undefined
      directFiles = Array.isArray(body.directFiles) ? body.directFiles : []
    } else {
      const formData = await req.formData()
      evaluationId = formData.get('evaluationId') as string
      rawAspectCode = formData.get('aspectCode') as string
      slotKey = formData.get('slotKey') as string
      title = (formData.get('title') as string) || 'Dokumen Bukti Dukung'
      unitId = (formData.get('unitId') as string) || 'unit_shared'
      uploaderName = (formData.get('uploaderName') as string) || 'Admin OPD'
      note = (formData.get('note') as string) || undefined

      const filesRaw = formData.getAll('files').length > 0
        ? formData.getAll('files')
        : formData.getAll('file')
      files = filesRaw.filter((f): f is File => f instanceof File && f.size > 0)
    }

    const aspectCode = normalizeAspectCode(rawAspectCode)

    if (!evaluationId || !rawAspectCode || !slotKey) {
      return NextResponse.json(
        { success: false, error: 'Parameter evaluationId, aspectCode, dan slotKey wajib diisi.' },
        { status: 400 }
      )
    }

    if (files.length === 0 && directFiles.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada berkas file yang disertakan.' },
        { status: 400 }
      )
    }

    // Ambil data preset slot untuk identifikasi tipe dokumen (PDF vs IMAGE vs HYBRID)
    const { PEKPPP_EVIDENCE_SLOTS } = await import('../../../../core/domain/evidence-slots-preset')
    const preset = PEKPPP_EVIDENCE_SLOTS.find((s) => s.slotKey === slotKey)
    const isImageOnlySlot = preset?.documentType === 'IMAGE'
    const isDocOnlySlot = preset?.documentType === 'PDF' && preset?.slotKey === 'sk_sp'
    const isHybridSlot = !isImageOnlySlot && !isDocOnlySlot

    // Ambil data submission yang sudah ada untuk memeriksa kuota berkas
    const existing = await db.indicatorEvidenceSubmission.findFirst({
      where: {
        evaluationId,
        aspectCode: { in: [rawAspectCode, aspectCode] },
        slotKey
      }
    })

    const existingAttachments = extractAttachments(existing)
    const rule = await getRuleForSlot(slotKey, preset?.documentType)

    // Validasi Kuota Jumlah Berkas Dinamis
    if (existingAttachments.length + files.length > rule.maxTotalFiles) {
      return NextResponse.json(
        {
          success: false,
          error: `Batas kuota terlampaui! Maksimal ${rule.maxTotalFiles} berkas untuk slot "${preset?.title || title}". Saat ini sudah ada ${existingAttachments.length} berkas.`
        },
        { status: 400 }
      )
    }

    // Validasi Format & Ukuran Tiap Berkas
    for (const file of files) {
      const isImg = file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|svg)$/i.test(file.name)
      const isDoc =
        file.name.toLowerCase().endsWith('.pdf') ||
        file.name.toLowerCase().endsWith('.doc') ||
        file.name.toLowerCase().endsWith('.docx') ||
        file.type === 'application/pdf' ||
        file.type.includes('word') ||
        file.type.includes('officedocument')

      if (rule.allowedDocumentType === 'PDF_ONLY' && isImg) {
        return NextResponse.json(
          {
            success: false,
            error: `Slot "${preset?.title || title}" hanya menerima dokumen resmi PDF/Word. Berkas foto "${file.name}" ditolak.`
          },
          { status: 400 }
        )
      }

      if (rule.allowedDocumentType === 'IMAGE_ONLY' && !isImg) {
        return NextResponse.json(
          {
            success: false,
            error: `Slot "${preset?.title || title}" khusus untuk dokumentasi foto/gambar. Berkas dokumen "${file.name}" ditolak.`
          },
          { status: 400 }
        )
      }

      if (!isImg && !isDoc) {
        return NextResponse.json(
          {
            success: false,
            error: `Format berkas "${file.name}" tidak didukung. Format yang diizinkan: PDF, DOCX, JPG, PNG, WEBP.`
          },
          { status: 400 }
        )
      }

      const allowedLimitMb = isImg
        ? (rule.maxImageSizeMb ?? rule.maxFileSizeMb ?? 3)
        : (rule.maxPdfSizeMb ?? rule.maxFileSizeMb ?? 20)
      const maxSizeBytes = allowedLimitMb * 1024 * 1024

      if (file.size > maxSizeBytes) {
        const actualMb = (file.size / (1024 * 1024)).toFixed(1)
        return NextResponse.json(
          {
            success: false,
            error: `Ukuran berkas ${isImg ? 'foto' : 'dokumen'} "${file.name}" (${actualMb} MB) melebihi batas maksimal ${allowedLimitMb} MB untuk slot ini.`
          },
          { status: 413 }
        )
      }
    }

    // Proses Unggah Seluruh Berkas ke Storage
    const newAttachments: EvidenceAttachmentItem[] = [...existingAttachments]
    const newActivities: any[] = []

    for (const df of directFiles) {
      const attachmentId = `att_${Date.now()}_${Math.random().toString(36).substring(7)}`
      newAttachments.push({
        id: attachmentId,
        fileUrl: df.fileUrl,
        fileName: df.fileName,
        fileSize: df.fileSize,
        fileType: df.fileType,
        storageProvider: 'R2',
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
        fileName: df.fileName,
        fileUrl: df.fileUrl,
        previousUrl: null,
        note: note || `Mengunggah berkas langsung: ${df.fileName}`
      })
    }

    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)

      const uploadResult = await StorageService.uploadFile({
        buffer,
        fileName: file.name,
        mimeType: file.type,
        unitId,
        aspectCode,
        slotKey
      })

      if (!uploadResult.success) {
        return NextResponse.json(
          { success: false, error: uploadResult.error || `Gagal mengunggah berkas ${file.name}.` },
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
        note: note || `Mengunggah berkas: ${uploadResult.fileName}`
      })
    }

    // Sinkronkan ke Basis Data (upsert dengan array attachments)
    const latestAttachment = newAttachments[newAttachments.length - 1]
    const existingHistory = (Array.isArray(existing?.history) ? existing!.history : []) as any[]
    const updatedHistory = [...existingHistory, ...newActivities]

    const submission = await db.indicatorEvidenceSubmission.upsert({
      where: {
        evaluationId_aspectCode_slotKey: {
          evaluationId,
          aspectCode,
          slotKey
        }
      },
      update: {
        fileUrl: latestAttachment.fileUrl,
        fileName: latestAttachment.fileName,
        fileSize: latestAttachment.fileSize,
        fileType: latestAttachment.fileType,
        storageProvider: latestAttachment.storageProvider,
        attachments: newAttachments as any,
        uploaderName,
        history: updatedHistory,
        isInherited: false
      },
      create: {
        evaluationId,
        aspectCode,
        slotKey,
        title,
        fileUrl: latestAttachment.fileUrl,
        fileName: latestAttachment.fileName,
        fileSize: latestAttachment.fileSize,
        fileType: latestAttachment.fileType,
        storageProvider: latestAttachment.storageProvider,
        attachments: newAttachments as any,
        uploaderName,
        history: updatedHistory,
        isInherited: false
      }
    })

    // Dual-Sync: Sinkronkan state terbaru slot ke Master Bukti Dukung Unit (Living Document)
    await EvidenceMasterService.syncSubmissionToMaster(evaluationId, aspectCode, slotKey)

    // SOKET AI PRE-EVALUATOR: Hanya dipicu otomatis jika mode diatur INSTANT oleh Admin.
    try {
      const { getAiEvaluatorConfig } = await import('../../../../services/system-setting-service')
      const config = await getAiEvaluatorConfig()
      if (config.executionMode === 'INSTANT') {
        const { AiEvaluatorService } = await import('../../../../services/ai-evaluator-service')
        await AiEvaluatorService.runPreEvaluation(evaluationId, aspectCode)
      }
    } catch (aiErr) {
      console.warn('AI Pre-Evaluation trigger error (non-fatal):', aiErr)
    }

    return NextResponse.json({
      success: true,
      submission,
      uploadedCount: files.length,
      totalAttachments: newAttachments.length
    })
  } catch (err: any) {
    console.error('Error in evidence upload route:', err)
    return NextResponse.json(
      { success: false, error: err.message || 'Terjadi kesalahan server.' },
      { status: 500 }
    )
  }
}
