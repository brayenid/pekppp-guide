// src/lib/direct-upload-client.ts
// Helper client bersama untuk Direct Upload (Presigned PUT URL) langsung dari browser ke R2
// Otomatis mengembalikan null jika R2 tidak aktif atau CORS diblokir sehingga caller bisa fallback ke server

export interface DirectUploadResult {
  fileUrl: string
  fileName: string
  fileSize: number
  fileType: 'PDF' | 'IMAGE' | 'DOCUMENT' | 'LINK'
  mimeType: string
  storageProvider: 'R2'
}

export async function tryDirectUploadToR2(
  file: File | Blob,
  params: {
    fileName: string
    mimeType?: string
    unitId: string
    aspectCode: string
    slotKey: string
    onProgress?: (percent: number) => void
  }
): Promise<DirectUploadResult | null> {
  try {
    const mimeType = params.mimeType || file.type || 'application/octet-stream'

    const presignRes = await fetch('/api/storage/presign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: params.fileName,
        mimeType,
        unitId: params.unitId,
        aspectCode: params.aspectCode,
        slotKey: params.slotKey
      })
    })

    if (!presignRes.ok) return null
    const presignData = await presignRes.json().catch(() => null)
    if (!presignData?.success || !presignData?.presignedUrl) return null

    // Upload langsung via XHR agar bisa pantau progress (atau fetch PUT)
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('PUT', presignData.presignedUrl, true)
      xhr.setRequestHeader('Content-Type', mimeType)

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && params.onProgress) {
          params.onProgress(Math.round((e.loaded / e.total) * 100))
        }
      }
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve()
        } else {
          reject(new Error(`Direct PUT gagal (HTTP ${xhr.status})`))
        }
      }
      xhr.onerror = () => reject(new Error('Direct PUT network/CORS error'))
      xhr.send(file)
    })

    return {
      fileUrl: presignData.fileUrl,
      fileName: presignData.fileName,
      fileSize: file.size,
      fileType: presignData.fileType,
      mimeType,
      storageProvider: 'R2'
    }
  } catch (err) {
    console.warn('Direct upload R2 fallback ke server:', err)
    return null
  }
}
