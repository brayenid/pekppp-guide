// src/app/api/admin/media/compress/route.ts
// Endpoint Safe-Replace untuk menyimpan hasil kompresi berkas (MediaAsset maupun UnitEvidenceMaster)

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/services/db'
import { getCurrentUserAction } from '@/actions/auth-actions'
import { StorageService } from '@/services/storage-service'
import { EvidenceMasterService } from '@/services/evidence-master-service'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUserAction()
    if (!user || user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 })
    }

    const contentType = req.headers.get('content-type') || ''
    let file: File | null = null
    let sourceType = 'MEDIA_ASSET'
    let assetId = ''
    let masterId = ''
    let attachmentId = ''
    let directUpload: {
      fileUrl: string
      fileName: string
      fileSize: number
      fileType: string
      mimeType?: string
    } | null = null

    if (contentType.includes('application/json')) {
      const body = await req.json()
      sourceType = body.sourceType || 'MEDIA_ASSET'
      assetId = body.assetId || ''
      masterId = body.masterId || ''
      attachmentId = body.attachmentId || ''
      if (body.directFileUrl) {
        directUpload = {
          fileUrl: body.directFileUrl,
          fileName: body.directFileName || 'compressed.pdf',
          fileSize: Number(body.directFileSize || 0),
          fileType: body.directFileType || 'PDF',
          mimeType: body.directMimeType
        }
      }
    } else {
      const formData = await req.formData()
      file = formData.get('file') as File | null
      sourceType = (formData.get('sourceType') as string) || 'MEDIA_ASSET'
      assetId = (formData.get('assetId') as string) || ''
      masterId = (formData.get('masterId') as string) || ''
      attachmentId = (formData.get('attachmentId') as string) || ''
    }

    if (!file && !directUpload) {
      return NextResponse.json({ success: false, error: 'Berkas hasil kompresi tidak ditemukan.' }, { status: 400 })
    }

    const buffer = file ? Buffer.from(await file.arrayBuffer()) : null

    // ── CASE 1: UnitEvidenceMaster ──
    if (sourceType === 'EVIDENCE_MASTER' && masterId) {
      const existing = await db.unitEvidenceMaster.findUnique({ where: { id: masterId } })
      if (!existing) {
        return NextResponse.json({ success: false, error: 'Data bukti dukung tidak ditemukan.' }, { status: 404 })
      }

      const uploadRes = directUpload
        ? {
            success: true,
            provider: 'R2' as const,
            fileUrl: directUpload.fileUrl,
            fileName: directUpload.fileName,
            fileSize: directUpload.fileSize,
            fileType: directUpload.fileType as any
          }
        : await StorageService.uploadFile({
            buffer: buffer!,
            fileName: file!.name,
            mimeType: file!.type || 'application/pdf',
            unitId: existing.unitId,
            aspectCode: existing.aspectCode,
            slotKey: existing.slotKey
          })

      if (!uploadRes.success) {
        return NextResponse.json({ success: false, error: uploadRes.error || 'Gagal mengunggah berkas terkompresi.' }, { status: 500 })
      }

      const oldAttachments = Array.isArray(existing.attachments) ? (existing.attachments as any[]) : []
      let oldFileUrlToDelete: string | null = null

      const updatedAttachments = oldAttachments.map((att) => {
        if (att?.id === attachmentId || (attachmentId === 'legacy' && att?.fileUrl === existing.fileUrl)) {
          oldFileUrlToDelete = att.fileUrl
          return {
            ...att,
            fileUrl: uploadRes.fileUrl,
            fileName: uploadRes.fileName,
            fileSize: uploadRes.fileSize,
            fileType: uploadRes.fileType,
            storageProvider: uploadRes.provider,
            compressedAt: new Date().toISOString()
          }
        }
        return att
      })

      if (!oldFileUrlToDelete && existing.fileUrl) {
        oldFileUrlToDelete = existing.fileUrl
      }

      const isLatestMatch = existing.fileUrl === oldFileUrlToDelete
      const existingHistory = Array.isArray(existing.history) ? (existing.history as any[]) : []
      const compressActivity = {
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        action: 'COMPRESS',
        actorName: user.fullName || 'Super Admin',
        fileName: uploadRes.fileName,
        fileUrl: uploadRes.fileUrl,
        previousUrl: oldFileUrlToDelete,
        note: `Kompresi berkas melalui Pustaka Media (${(uploadRes.fileSize / 1024).toFixed(1)} KB)`
      }

      await db.unitEvidenceMaster.update({
        where: { id: masterId },
        data: {
          ...(isLatestMatch
            ? {
                fileUrl: uploadRes.fileUrl,
                fileName: uploadRes.fileName,
                fileSize: uploadRes.fileSize,
                fileType: uploadRes.fileType,
                storageProvider: uploadRes.provider
              }
            : {}),
          attachments: updatedAttachments as any,
          history: [compressActivity, ...existingHistory] as any
        }
      })

      await EvidenceMasterService.syncMasterToActivePeriodEvaluation(
        existing.unitId,
        existing.aspectCode,
        existing.slotKey
      )

      // Hapus berkas lama setelah DB berhasil diperbarui (Safe Replace)
      if (oldFileUrlToDelete && oldFileUrlToDelete !== uploadRes.fileUrl) {
        await StorageService.deleteFile(oldFileUrlToDelete).catch(() => {})
      }

      return NextResponse.json({
        success: true,
        newFileUrl: uploadRes.fileUrl,
        newFileName: uploadRes.fileName,
        newFileSize: uploadRes.fileSize
      })
    }

    // ── CASE 2: MediaAsset ──
    if (!assetId) {
      return NextResponse.json({ success: false, error: 'Parameter assetId wajib disertakan.' }, { status: 400 })
    }

    const media = await db.mediaAsset.findUnique({ where: { id: assetId } })
    if (!media) {
      return NextResponse.json({ success: false, error: 'Aset media tidak ditemukan.' }, { status: 404 })
    }

    const uploadRes = directUpload
      ? {
          success: true,
          provider: 'R2' as const,
          fileUrl: directUpload.fileUrl,
          fileName: directUpload.fileName,
          fileSize: directUpload.fileSize,
          fileType: directUpload.fileType as any
        }
      : await StorageService.uploadFile({
          buffer: buffer!,
          fileName: file!.name,
          mimeType: file!.type || media.mimeType || 'application/octet-stream',
          unitId: 'media-library',
          aspectCode: 'MEDIA',
          slotKey: 'compressed'
        })

    if (!uploadRes.success) {
      return NextResponse.json({ success: false, error: (uploadRes as any).error || 'Gagal mengunggah berkas terkompresi.' }, { status: 500 })
    }

    const oldUrl = media.fileUrl
    await db.mediaAsset.update({
      where: { id: assetId },
      data: {
        fileUrl: uploadRes.fileUrl,
        fileName: uploadRes.fileName,
        fileSize: uploadRes.fileSize,
        fileType: uploadRes.fileType,
        mimeType: directUpload?.mimeType || file?.type || media.mimeType,
        storageProvider: uploadRes.provider
      }
    })

    if (oldUrl && oldUrl !== uploadRes.fileUrl) {
      await StorageService.deleteFile(oldUrl).catch(() => {})
    }

    return NextResponse.json({
      success: true,
      newFileUrl: uploadRes.fileUrl,
      newFileName: uploadRes.fileName,
      newFileSize: uploadRes.fileSize
    })
  } catch (err: any) {
    console.error('Error in POST /api/admin/media/compress:', err)
    return NextResponse.json(
      { success: false, error: err.message || 'Gagal memproses kompresi berkas.' },
      { status: 500 }
    )
  }
}
