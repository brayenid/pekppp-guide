// src/app/admin/artikel/AdminArticleListClient.tsx
'use client'

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import {
  FileText,
  Search,
  Plus,
  ExternalLink,
  Eye,
  Edit,
  Trash2,
  Clock,
  Sparkles,
  TrendingUp,
  Loader2,
  CheckCircle2,
  X
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Button } from '../../../components/ui/Button'
import { StatCard } from '../../../components/ui/StatCard'
import { UnderlineTabs } from '../../../components/ui/Tabs'
import { FilterToolbar, SearchInput, FilterSelectGroup } from '../../../components/ui/FilterToolbar'
import { TableShell } from '../../../components/ui/TableShell'
import { Pagination } from '../../../components/ui/Pagination'
import {
  ArticleItem,
  getAdminArticlesAction,
  togglePublishArticleAction,
  deleteArticleAction
} from '../../../actions/article-actions'

function formatDateIndo(dateStr?: string | Date | null): string {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(d)
}

const PAGE_SIZE = 10

export function AdminArticleListClient({
  initialArticles,
  initialTotal,
  initialHasMore,
  initialMetrics,
  initialCategories
}: {
  initialArticles: ArticleItem[]
  initialTotal: number
  initialHasMore: boolean
  initialMetrics: {
    totalArticles: number
    totalPublished: number
    totalDraft: number
    totalViews: number
  }
  initialCategories: string[]
}) {
  const [articles, setArticles] = useState<ArticleItem[]>(initialArticles)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(initialTotal)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isFiltering, setIsFiltering] = useState(false)

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL')
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const [metrics, setMetrics] = useState(initialMetrics)
  const [categories, setCategories] = useState<string[]>(initialCategories)

  const loadMoreRef = useRef<HTMLDivElement | null>(null)

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 350)
    return () => clearTimeout(handler)
  }, [search])

  // Filter change refetch (reset to page 1)
  const isFirstMount = useRef(true)
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false
      return
    }

    let isCancelled = false
    setIsFiltering(true)

    getAdminArticlesAction({
      page: 1,
      limit: PAGE_SIZE,
      search: debouncedSearch,
      category: selectedCategory,
      status: selectedStatus
    })
      .then((res) => {
        if (!isCancelled && res.success) {
          setArticles(res.items || [])
          setPage(1)
          setTotal(res.total || 0)
          setHasMore(Boolean(res.hasMore))
          if (res.metrics) setMetrics(res.metrics)
          if (res.availableCategories) setCategories(res.availableCategories)
        }
      })
      .catch((err) => {
        console.error('Error filtering articles:', err)
      })
      .finally(() => {
        if (!isCancelled) setIsFiltering(false)
      })

    return () => {
      isCancelled = true
    }
  }, [debouncedSearch, selectedCategory, selectedStatus])

  // Page-based server fetch for reusable Pagination component
  const handlePageChange = useCallback(
    async (nextPage: number) => {
      if (isLoadingMore || isFiltering || nextPage === page) return
      setIsLoadingMore(true)
      try {
        const res = await getAdminArticlesAction({
          page: nextPage,
          limit: PAGE_SIZE,
          search: debouncedSearch,
          category: selectedCategory,
          status: selectedStatus
        })
        if (res.success) {
          setArticles(res.items || [])
          setPage(nextPage)
          setTotal(res.total || 0)
          setHasMore(Boolean(res.hasMore))
          if (res.metrics) setMetrics(res.metrics)
        }
      } catch (err) {
        console.error('Error loading articles page:', err)
      } finally {
        setIsLoadingMore(false)
      }
    },
    [isLoadingMore, isFiltering, page, debouncedSearch, selectedCategory, selectedStatus]
  )

  // Toggle publish
  const handleTogglePublish = async (id: string, currentStatus: boolean) => {
    try {
      setTogglingId(id)
      const res = await togglePublishArticleAction(id, !currentStatus)
      if (res.success) {
        const nextStatus = res.isPublished ?? !currentStatus
        setArticles((prev) =>
          prev.map((a) => (a.id === id ? { ...a, isPublished: nextStatus } : a))
        )
        if (res.metrics) {
          setMetrics(res.metrics)
        } else {
          setMetrics((prev) => {
            const pubChange = nextStatus ? 1 : -1
            return {
              ...prev,
              totalPublished: Math.max(0, prev.totalPublished + pubChange),
              totalDraft: Math.max(0, prev.totalDraft - pubChange)
            }
          })
        }
        toast.success(
          nextStatus ? 'Artikel berhasil dipublikasikan!' : 'Artikel diubah menjadi draf.'
        )
      } else {
        toast.error(res.error || 'Gagal mengubah status publikasi.')
      }
    } catch {
      toast.error('Terjadi kesalahan.')
    } finally {
      setTogglingId(null)
    }
  }

  // Delete
  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Hapus artikel "${title}" secara permanen? Tindakan ini tidak dapat dibatalkan.`)) {
      return
    }

    try {
      setIsDeletingId(id)
      const res = await deleteArticleAction(id)
      if (res.success) {
        setArticles((prev) => prev.filter((a) => a.id !== id))
        setTotal((prev) => Math.max(0, prev - 1))
        if (res.metrics) {
          setMetrics(res.metrics)
        } else {
          setMetrics((prev) => ({
            ...prev,
            totalArticles: Math.max(0, prev.totalArticles - 1)
          }))
        }
        toast.success('Artikel berhasil dihapus.')
      } else {
        toast.error(res.error || 'Gagal menghapus artikel.')
      }
    } catch {
      toast.error('Terjadi kesalahan saat menghapus.')
    } finally {
      setIsDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <PageHeader
        title="Pengelolaan Artikel & Kabar Berita PEKPPP"
        description="Pusat publikasi berita, panduan praktis, tips evaluasi, dan inovasi pelayanan publik yang teroptimasi SEO untuk menjangkau lokus dan masyarakat."
        actions={
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/kabar"
              target="_blank"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 text-xs font-medium border border-slate-200 dark:border-slate-800 transition-all cursor-pointer box-border shrink-0">
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Lihat Halaman Publik</span>
            </Link>

            <Link href="/admin/artikel/tulis">
              <Button
                variant="brand"
                size="sm"
                leftIcon={<Plus className="w-4 h-4" />}>
                Tulis Artikel Baru
              </Button>
            </Link>
          </div>
        }
      />

      {/* ── Metric Summary Cards (Reusable StatCard) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Total Artikel"
          value={Math.max(0, metrics.totalArticles)}
          sublabel="Artikel terdaftar"
          icon={<FileText className="w-3.5 h-3.5" />}
        />
        <StatCard
          label="Diterbitkan (Live)"
          value={Math.max(0, metrics.totalPublished)}
          valueClassName="text-emerald-600 dark:text-emerald-400"
          sublabel="Tampil di portal publik"
          icon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
        />
        <StatCard
          label="Draf / Tersimpan"
          value={Math.max(0, metrics.totalDraft)}
          valueClassName="text-amber-600 dark:text-amber-400"
          sublabel="Belum dipublikasikan"
          icon={<Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
        />
        <StatCard
          label="Total Pembaca"
          value={metrics.totalViews}
          valueClassName="text-brand"
          sublabel="Kunjungan pembaca publik"
          icon={<TrendingUp className="w-3.5 h-3.5 text-brand" />}
        />
      </div>

      {/* ── Compact Pill Tabs + Search & Filter Toolbar ── */}
      <UnderlineTabs<'ALL' | 'PUBLISHED' | 'DRAFT'>
        items={[
          { id: 'ALL', label: 'Semua', count: metrics.totalArticles },
          { id: 'PUBLISHED', label: 'Live', count: metrics.totalPublished },
          { id: 'DRAFT', label: 'Draf', count: metrics.totalDraft }
        ]}
        activeId={selectedStatus}
        onChange={(val) => setSelectedStatus(val)}
        rightContent={
          <FilterToolbar>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Cari artikel..."
            />
            <FilterSelectGroup
              filters={[
                {
                  id: 'category',
                  ariaLabel: 'Filter Kategori',
                  value: selectedCategory,
                  onChange: setSelectedCategory,
                  options: [
                    { value: 'ALL', label: 'Semua Kategori' },
                    ...categories.map((cat) => ({ value: cat, label: cat }))
                  ]
                }
              ]}
            />
          </FilterToolbar>
        }
      />

      {/* ── Table of Articles (Skeleton Loading, No Blur) ── */}
      <TableShell
        footer={
          total > 0 ? (
            <Pagination
              currentPage={page}
              totalPages={Math.max(1, Math.ceil(total / PAGE_SIZE))}
              totalItems={total}
              pageSize={PAGE_SIZE}
              onPageChange={handlePageChange}
              className="!pt-0 !border-t-0"
            />
          ) : undefined
        }>
        {isFiltering || isLoadingMore ? (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Artikel &amp; Ringkasan</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Statistik</th>
                <th className="py-3 px-4">Diperbarui</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
              {Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="py-3.5 px-4">
                    <div className="flex items-start gap-3">
                      <div className="w-14 h-10 rounded-lg bg-slate-200/80 dark:bg-slate-800 shrink-0" />
                      <div className="space-y-1.5 flex-1">
                        <div className="h-3.5 w-3/4 rounded bg-slate-200/80 dark:bg-slate-800" />
                        <div className="h-2.5 w-1/2 rounded bg-slate-100 dark:bg-slate-800/60" />
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-5 w-20 rounded-full bg-slate-200/70 dark:bg-slate-800" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-5 w-16 rounded-full bg-slate-200/70 dark:bg-slate-800" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-3.5 w-14 rounded bg-slate-200/70 dark:bg-slate-800" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-3.5 w-20 rounded bg-slate-200/70 dark:bg-slate-800" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-6 w-16 rounded-lg bg-slate-200/70 dark:bg-slate-800 ml-auto" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : articles.length === 0 ? (
          <div className="p-10 text-center space-y-2.5">
            <FileText className="w-9 h-9 text-slate-400 mx-auto stroke-[1.5]" />
            <h3 className="text-sm font-semibold text-ink">Tidak ada artikel ditemukan</h3>
            <p className="text-xs text-ink-muted max-w-md mx-auto">
              {debouncedSearch
                ? `Tidak ada artikel yang cocok dengan pencarian "${debouncedSearch}".`
                : 'Belum ada artikel yang ditambahkan. Buat artikel pertama Anda untuk mengisi halaman kabar.'}
            </p>
            {!debouncedSearch && (
              <Link href="/admin/artikel/tulis">
                <Button variant="brand" size="sm" className="mt-2" leftIcon={<Plus className="w-4 h-4" />}>
                  Tulis Artikel Sekarang
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Artikel &amp; Ringkasan</th>
                <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Status &amp; Publikasi</th>
                  <th className="py-3 px-4 text-center">Pembaca</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {articles.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-subtle/40 transition-colors group">
                    {/* Judul & Cover */}
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="flex items-start gap-3">
                        {item.coverImageAsset?.fileUrl ? (
                          <div className="w-14 h-12 rounded-lg overflow-hidden border border-line shrink-0 bg-surface-subtle">
                            <img
                              src={
                                item.coverImageAsset.fileUrl.startsWith('http') ||
                                item.coverImageAsset.fileUrl.startsWith('/')
                                  ? item.coverImageAsset.fileUrl
                                  : `/api/media/${item.coverImageAsset.id}/preview`
                              }
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-14 h-12 rounded-lg border border-line shrink-0 bg-surface-subtle flex items-center justify-center text-ink-muted">
                            <FileText className="w-5 h-5 opacity-40" />
                          </div>
                        )}

                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {item.isFeatured && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                                FEATURED
                              </span>
                            )}
                            <h4 className="font-semibold text-ink text-sm hover:text-brand transition-colors line-clamp-1">
                              <Link href={`/admin/artikel/${item.id}/edit`}>{item.title}</Link>
                            </h4>
                          </div>

                          <p className="text-[11px] text-ink-muted line-clamp-1 font-mono">
                            /kabar/{item.slug}
                          </p>

                          {item.excerpt && (
                            <p className="text-[11px] text-ink-secondary line-clamp-1">
                              {item.excerpt}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Kategori */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-brand/10 text-brand border border-brand/20">
                        {item.category}
                      </span>
                    </td>

                    {/* Status Publikasi */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(item.id, item.isPublished)}
                          disabled={togglingId === item.id}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                            item.isPublished
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20 hover:bg-amber-500/20'
                          }`}>
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              item.isPublished ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                            }`}
                          />
                          <span>{item.isPublished ? 'Diterbitkan' : 'Draf'}</span>
                        </button>

                        <div className="text-[10px] text-ink-muted">
                          {item.publishedAt
                            ? `Rilis: ${formatDateIndo(item.publishedAt)}`
                            : `Update: ${formatDateIndo(item.updatedAt)}`}
                        </div>
                      </div>
                    </td>

                    {/* View Count */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-center">
                      <div className="font-mono font-semibold text-ink">
                        {item.viewCount || 0}
                      </div>
                      <div className="text-[10px] text-ink-muted">{item.readingTime || 1} min baca</div>
                    </td>

                    {/* Aksi */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.isPublished && (
                          <Link
                            href={`/kabar/${item.slug}`}
                            target="_blank"
                            className="p-1.5 rounded-lg text-ink-muted hover:text-brand hover:bg-surface-subtle transition-colors"
                            title="Pratinjau Halaman Publik">
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        )}

                        <Link
                          href={`/admin/artikel/${item.id}/edit`}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors"
                          title="Edit Artikel">
                          <Edit className="w-4 h-4" />
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleDelete(item.id, item.title)}
                          disabled={isDeletingId === item.id}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                          title="Hapus Artikel">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
        )}
      </TableShell>
    </div>
  )
}
