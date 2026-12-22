// src/app/api/admin/media/route.ts
// Server-Side Unified Pagination API Route for Media Manager (MediaAsset + UnitEvidenceMaster)

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUserAction } from '@/actions/auth-actions'
import { getMediaAssetsAction } from '@/actions/media-actions'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUserAction()
    if (!user || user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '18', 10) || 18))
    const search = (searchParams.get('search') || '').trim()
    const category = searchParams.get('category') || 'ALL'
    const fileType = searchParams.get('fileType') || 'ALL'
    const sortBy = (searchParams.get('sortBy') || 'newest') as any

    const res = await getMediaAssetsAction({
      page,
      limit,
      search: search || undefined,
      category,
      fileType,
      sortBy,
      includeEvidence: true
    })

    return NextResponse.json({
      success: res.success,
      items: res.items,
      totalCount: res.totalCount,
      totalAllCount: res.totalAllCount,
      totalSizeBytes: res.totalSizeBytes,
      categoryCounts: res.categoryCounts,
      fileTypeCounts: res.fileTypeCounts,
      page: res.page,
      limit: res.limit,
      totalPages: res.totalPages
    })
  } catch (error: any) {
    console.error('Error in GET /api/admin/media:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Gagal memuat pustaka media.' },
      { status: 500 }
    )
  }
}
