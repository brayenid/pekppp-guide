// src/app/admin/periode/[year]/pairing/PairingPageClient.tsx
'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Link2,
  Unlink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Search,
  Loader2,
  ShieldCheck
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '../../../../../components/ui/PageHeader'
import { Button } from '../../../../../components/ui/Button'
import {
  getMenpanReconciliationDataAction,
  saveMenpanBulkReconciliationAction,
  unbindEvaluationFromMenpanAction
} from '../../../../../actions/menpan-actions'

interface BoundItem {
  evaluationId: string
  unitId: string
  unitName: string
  categoryName: string
  menpanEvaluationId: string
  menpanEvaluationName: string
  menpanFormSheetName: string
  isPriority: boolean
  syncedAt: string | null
}

interface LocalUnitOption {
  id: string
  name: string
  categoryName: string
}

interface RemoteCandidate {
  remoteUuid: string
  remoteName: string
  formSheetName?: string
  forms?: Array<{ formCode: 'F01' | 'F02' | 'F03'; uuid: string; formSheetId?: string; formSheetName: string }>
  status?: 'BOUND' | 'EXACT_MATCH' | 'SUGGESTED_MATCH' | 'UNMATCHED'
  unitId?: string | null
  unitName?: string | null
  suggestedUnitId?: string | null
  suggestedUnitName?: string | null
  isPriority?: boolean
}

export function PairingPageClient({
  year,
  periodTitle,
  initialBound,
  allUnits
}: {
  year: number
  periodTitle: string
  initialBound: BoundItem[]
  allUnits: LocalUnitOption[]
}) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'remote' | 'bound'>('remote')
  const [boundList, setBoundList] = useState<BoundItem[]>(initialBound)
  const [remoteList, setRemoteList] = useState<RemoteCandidate[]>([])
  const [selectedUnitByRemote, setSelectedUnitByRemote] = useState<Record<string, string>>({})
  const [isLoadingRemote, setIsLoadingRemote] = useState(false)
  const [remoteError, setRemoteError] = useState<string | null>(null)
  const [savingRemoteId, setSavingRemoteId] = useState<string | null>(null)
  const [unbindingId, setUnbindingId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNBOUND' | 'BOUND'>('ALL')
  const [priorityByRemote, setPriorityByRemote] = useState<Record<string, boolean>>({})

  const boundUnitIds = useMemo(() => new Set(boundList.map((b) => b.unitId)), [boundList])
  const boundRemoteIds = useMemo(() => new Set(boundList.map((b) => b.menpanEvaluationId)), [boundList])

  async function loadRemoteCandidates() {
    setIsLoadingRemote(true)
    setRemoteError(null)
    try {
      const res: any = await getMenpanReconciliationDataAction(year)
      if (!res?.success) {
        setRemoteError(res?.message || 'Gagal memuat daftar lokus dari server MenPAN-RB.')
        setRemoteList([])
        return
      }
      const rows: RemoteCandidate[] = res.rows || res.items || []
      setRemoteList(rows)

      // Pre-fill rekomendasi unit & prioritas
      const initSel: Record<string, string> = {}
      const initPrio: Record<string, boolean> = {}
      for (const r of rows) {
        initPrio[r.remoteUuid] = Boolean(r.isPriority)
        const recUnitId = r.unitId || r.suggestedUnitId
        if (r.status !== 'BOUND' && recUnitId && !boundUnitIds.has(recUnitId)) {
          initSel[r.remoteUuid] = recUnitId
        }
      }
      setSelectedUnitByRemote(initSel)
      setPriorityByRemote(initPrio)
    } catch (err: any) {
      setRemoteError(err?.message || 'Terjadi kesalahan saat menghubungi API MenPAN-RB.')
    } finally {
      setIsLoadingRemote(false)
    }
  }

  useEffect(() => {
    loadRemoteCandidates()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year])

  async function handlePairSingle(remote: RemoteCandidate) {
    const unitId = selectedUnitByRemote[remote.remoteUuid]
    if (!unitId) {
      toast.error('Silakan pilih unit lokal tujuan terlebih dahulu.')
      return
    }

    setSavingRemoteId(remote.remoteUuid)
    try {
      const res: any = await saveMenpanBulkReconciliationAction({
        year,
        entries: [
          {
            remoteUuid: remote.remoteUuid,
            remoteName: remote.remoteName,
            formSheetName: remote.formSheetName,
            forms: remote.forms,
            unitId,
            isPriority: priorityByRemote[remote.remoteUuid] ?? Boolean(remote.isPriority)
          }
        ]
      })

      if (!res?.success) {
        toast.error(res?.message || 'Pairing gagal: lokus atau unit sudah terpasang.')
        return
      }

      toast.success(`Berhasil memasangkan "${remote.remoteName}"!`)
      // Refresh data server agar 100% sinkron dengan DB
      router.refresh()
      const unitObj = allUnits.find((u) => u.id === unitId)
      if (unitObj) {
        setBoundList((prev) => [
          ...prev,
          {
            evaluationId: `tmp_${Date.now()}`,
            unitId: unitObj.id,
            unitName: unitObj.name,
            categoryName: unitObj.categoryName,
            menpanEvaluationId: remote.remoteUuid,
            menpanEvaluationName: remote.remoteName,
            menpanFormSheetName: remote.forms?.map((f) => f.formCode).join(' · ') || remote.formSheetName || 'F02',
            isPriority: Boolean(remote.isPriority),
            syncedAt: new Date().toISOString()
          }
        ])
      }
      setRemoteList((prev) =>
        prev.map((r) =>
          r.remoteUuid === remote.remoteUuid
            ? { ...r, status: 'BOUND', unitId, unitName: unitObj?.name || '' }
            : r
        )
      )
    } catch (err: any) {
      toast.error(err?.message || 'Terjadi kesalahan saat menyimpan pairing.')
    } finally {
      setSavingRemoteId(null)
    }
  }

  async function handleUnbind(item: BoundItem) {
    setUnbindingId(item.evaluationId)
    try {
      const res = await unbindEvaluationFromMenpanAction(item.evaluationId)
      if (!res.success) {
        toast.error(res.message || 'Gagal melepaskan tautan.')
        return
      }
      toast.success(`Tautan "${item.unitName}" berhasil dilepaskan.`)
      setBoundList((prev) => prev.filter((b) => b.evaluationId !== item.evaluationId))
      router.refresh()
      loadRemoteCandidates()
    } catch (err: any) {
      toast.error(err?.message || 'Terjadi kesalahan saat melepaskan tautan.')
    } finally {
      setUnbindingId(null)
    }
  }

  const filteredRemote = useMemo(() => {
    const q = search.trim().toLowerCase()
    return remoteList.filter((r) => {
      const isBound = r.status === 'BOUND' || boundRemoteIds.has(r.remoteUuid)
      if (statusFilter === 'BOUND' && !isBound) return false
      if (statusFilter === 'UNBOUND' && isBound) return false
      if (!q) return true
      return (
        r.remoteName.toLowerCase().includes(q) ||
        (r.unitName || r.suggestedUnitName || '').toLowerCase().includes(q)
      )
    })
  }, [remoteList, search, statusFilter, boundRemoteIds])

  const filteredBound = useMemo(() => {
    const q = search.trim().toLowerCase()
    return boundList.filter((b) => {
      if (!q) return true
      return (
        b.unitName.toLowerCase().includes(q) ||
        b.menpanEvaluationName.toLowerCase().includes(q)
      )
    })
  }, [boundList, search])

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      <PageHeader
        title={`Pairing Lokus MenPAN-RB · ${year}`}
        description={`Halaman khusus rekonsiliasi & pemasangan lokus lokal dengan portal MenPAN-RB (${periodTitle}).`}
        actions={
          <div className="flex items-center gap-2">
            <Link href={`/admin/periode/${year}`}>
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                Kembali ke Periode {year}
              </Button>
            </Link>
            <Button
              variant="brand"
              size="sm"
              onClick={loadRemoteCandidates}
              disabled={isLoadingRemote}
              leftIcon={<RefreshCw className={`w-4 h-4 ${isLoadingRemote ? 'animate-spin' : ''}`} />}>
              Muat Ulang Data MenPAN
            </Button>
          </div>
        }
      />

      {/* Tabs + Search */}
      <div className="p-4 rounded-2xl bg-surface border border-line flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('remote')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'remote'
                ? 'bg-brand text-white'
                : 'bg-surface-subtle text-ink-muted hover:text-ink border border-line'
            }`}>
            Pasangkan dari MenPAN ({remoteList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bound')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'bound'
                ? 'bg-emerald-600 text-white'
                : 'bg-surface-subtle text-ink-muted hover:text-ink border border-line'
            }`}>
            Sudah Terpasang ({boundList.length})
          </button>

          {activeTab === 'remote' && (
            <div className="flex items-center gap-1 ml-2 pl-2 border-l border-line">
              {(['ALL', 'UNBOUND', 'BOUND'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                    statusFilter === st
                      ? 'bg-brand/10 text-brand border border-brand/30'
                      : 'text-ink-muted hover:text-ink'
                  }`}>
                  {st === 'ALL' ? 'Semua' : st === 'UNBOUND' ? 'Belum Terpasang' : 'Sudah Terpasang'}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama lokus atau unit..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-line bg-surface-subtle/50 text-ink focus:outline-none focus:border-brand"
          />
        </div>
      </div>

      {/* Content */}
      {activeTab === 'remote' ? (
        <div className="rounded-2xl bg-surface border border-line overflow-hidden">
          {isLoadingRemote ? (
            <div className="p-12 text-center text-xs text-ink-muted flex flex-col items-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-brand" />
              <span>Mengambil daftar lokus dari portal MenPAN-RB...</span>
            </div>
          ) : remoteError ? (
            <div className="p-8 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
              <p className="text-sm font-semibold text-ink">Gagal Memuat Data MenPAN-RB</p>
              <p className="text-xs text-ink-muted max-w-md mx-auto">{remoteError}</p>
            </div>
          ) : filteredRemote.length === 0 ? (
            <div className="p-10 text-center text-xs text-ink-muted">
              Tidak ada lokus MenPAN-RB yang cocok dengan pencarian.
            </div>
          ) : (
            <div className="divide-y divide-line">
              {filteredRemote.map((remote) => {
                const isBound = remote.status === 'BOUND' || boundRemoteIds.has(remote.remoteUuid)
                const selectedUnit = selectedUnitByRemote[remote.remoteUuid] || ''
                const isSaving = savingRemoteId === remote.remoteUuid
                const boundTargetName =
                  remote.unitName ||
                  boundList.find((b) => b.menpanEvaluationId === remote.remoteUuid)?.unitName ||
                  'Unit Terdaftar'

                return (
                  <div
                    key={remote.remoteUuid}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-surface-subtle/30 transition-colors">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-ink">{remote.remoteName}</span>
                        {isBound && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" />
                            Sudah Terpasang
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-ink-muted font-mono">
                        UUID: {remote.remoteUuid} · Form: {remote.forms?.map((f) => f.formCode).join(', ') || remote.formSheetName || 'F02'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {isBound ? (
                        <>
                          <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium px-3 py-1.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
                            Terpasang ke: {boundTargetName}
                          </span>
                          {(() => {
                            const boundRec = boundList.find(
                              (b) => b.menpanEvaluationId === remote.remoteUuid || b.unitId === remote.unitId
                            )
                            if (!boundRec) return null
                            return (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleUnbind(boundRec)}
                                disabled={unbindingId === boundRec.evaluationId}
                                leftIcon={
                                  unbindingId === boundRec.evaluationId ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Unlink className="w-3.5 h-3.5 text-rose-600" />
                                  )
                                }>
                                Lepas / Ganti
                              </Button>
                            )
                          })()}
                        </>
                      ) : (
                        <>
                          <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted cursor-pointer select-none px-2">
                            <input
                              type="checkbox"
                              checked={priorityByRemote[remote.remoteUuid] ?? Boolean(remote.isPriority)}
                              onChange={(e) =>
                                setPriorityByRemote((prev) => ({
                                  ...prev,
                                  [remote.remoteUuid]: e.target.checked
                                }))
                              }
                              className="rounded border-line text-brand focus:ring-brand"
                            />
                            Prioritas
                          </label>

                          <select
                            value={selectedUnit}
                            onChange={(e) =>
                              setSelectedUnitByRemote((prev) => ({
                                ...prev,
                                [remote.remoteUuid]: e.target.value
                              }))
                            }
                            disabled={isSaving}
                            className="px-3 py-2 text-xs rounded-xl border border-line bg-surface text-ink max-w-xs focus:outline-none focus:border-brand">
                            <option value="">-- Pilih Unit Lokal --</option>
                            <option value="CREATE_NEW">+ Buat Unit Baru ({remote.remoteName})</option>
                            {allUnits.map((u) => {
                              const alreadyUsed = boundUnitIds.has(u.id)
                              return (
                                <option key={u.id} value={u.id} disabled={alreadyUsed}>
                                  {u.name} {alreadyUsed ? '(Sudah Terpasang)' : ''}
                                </option>
                              )
                            })}
                          </select>

                          <Button
                            variant="brand"
                            size="sm"
                            onClick={() => handlePairSingle(remote)}
                            disabled={isSaving || !selectedUnit}
                            leftIcon={
                              isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />
                            }>
                            {isSaving ? 'Menyimpan...' : 'Pasangkan'}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-surface border border-line overflow-hidden">
          {filteredBound.length === 0 ? (
            <div className="p-10 text-center text-xs text-ink-muted">
              Belum ada lokus yang terpasang dengan MenPAN-RB pada periode {year}.
            </div>
          ) : (
            <div className="divide-y divide-line">
              {filteredBound.map((item) => (
                <div
                  key={item.evaluationId}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="text-sm font-semibold text-ink">{item.unitName}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface-subtle border border-line text-ink-muted">
                        {item.categoryName}
                      </span>
                    </div>
                    <div className="text-xs text-ink-muted">
                      Terpasang ke MenPAN: <strong className="text-ink">{item.menpanEvaluationName}</strong> ({item.menpanFormSheetName})
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleUnbind(item)}
                    disabled={unbindingId === item.evaluationId}
                    leftIcon={
                      unbindingId === item.evaluationId ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Unlink className="w-3.5 h-3.5 text-rose-600" />
                      )
                    }>
                    Lepaskan Tautan
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
