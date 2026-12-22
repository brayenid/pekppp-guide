// src/app/api/storage/presign/route.ts
// Endpoint bersama untuk menerbitkan Presigned PUT URL Direct Upload ke Cloudflare R2

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserAction } from '@/actions/auth-actions'
import { StorageService } from '@/services/storage-service'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUserAction()
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const fileName = String(body.fileName || '').trim()
    const mimeType = String(body.mimeType || 'application/octet-stream').trim()
    const unitId = String(body.unitId || 'general').trim()
    const aspectCode = String(body.aspectCode || 'GENERAL').trim()
    const slotKey = String(body.slotKey || 'files').trim()

    if (!fileName) {
      return NextResponse.json({ success: false, error: 'Parameter fileName wajib disertakan.' }, { status: 400 })
    }

    const presign = await StorageService.createPresignedUploadUrl({
      fileName,
      mimeType,
      unitId,
      aspectCode,
      slotKey,
      expiresInSeconds: 300
    })

    if (!presign) {
      return NextResponse.json({
        success: false,
        fallbackRequired: true,
        error: 'Cloudflare R2 belum terkonfigurasi di server, gunakan upload standar.'
      })
    }

    return NextResponse.json({
      success: true,
      ...presign
    })
  } catch (err: any) {
    console.error('Error in POST /api/storage/presign:', err)
    return NextResponse.json(
      { success: false, fallbackRequired: true, error: err.message || 'Gagal menerbitkan URL upload.' },
      { status: 500 }
    )
  }
}
