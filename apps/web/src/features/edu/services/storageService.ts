import { apiRequest } from '../apiClient'

export type StorageCategory = 'avatar' | 'notes_pdf' | 'report_card' | 'audio' | 'document'

export interface UploadedFileRecord {
  id: string
  user_id: string
  bucket: string
  storage_path: string
  filename: string
  content_type: string
  size_bytes: number
  category: StorageCategory
  is_public: boolean
  storage_backend: string
  public_url?: string | null | undefined
  download_url?: string | null | undefined
  created_at: string
}

export const storageService = {
  async uploadFile(file: File | Blob, category: StorageCategory, filename?: string): Promise<UploadedFileRecord> {
    const form = new FormData()
    form.append('file', file, filename ?? (file instanceof File ? file.name : `${category}.bin`))
    form.append('category', category)
    return apiRequest<UploadedFileRecord>('/storage/upload', {
      method: 'POST',
      body: form,
    })
  },

  async listFiles(category?: StorageCategory): Promise<{ items: UploadedFileRecord[]; total: number }> {
    const qs = category ? `?category=${encodeURIComponent(category)}` : ''
    return apiRequest<{ items: UploadedFileRecord[]; total: number }>(`/storage/files${qs}`)
  },

  async getSignedUrl(fileId: string): Promise<{ id: string; url: string | null; expires_in: number | null }> {
    return apiRequest<{ id: string; url: string | null; expires_in: number | null }>(
      `/storage/files/${encodeURIComponent(fileId)}/signed-url`,
    )
  },

  async deleteFile(fileId: string): Promise<{ status: string; id: string }> {
    return apiRequest<{ status: string; id: string }>(
      `/storage/files/${encodeURIComponent(fileId)}`,
      { method: 'DELETE' },
    )
  },
}
