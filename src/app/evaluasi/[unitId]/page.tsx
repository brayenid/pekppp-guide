import { getEvaluationDetailsAction } from '../../../actions/evaluation-actions'
import { getF03DataAction } from '../../../actions/f03-actions'
import { getAspectEvidenceOverviewAction } from '../../../actions/evidence-slot-actions'
import { getEvidenceSlotsRulesConfig } from '../../../services/system-setting-service'
import { canAccessUnitEvaluation } from '../../../services/auth-guard'
import { db } from '../../../services/db'
import { EvaluationTabWrapper } from '../../../components/features/EvaluationTabWrapper'
import { Breadcrumb } from '../../../components/ui/Breadcrumb'
import { EvaluationWorkspaceLayout } from '../../../components/features/EvaluationWorkspaceLayout'
import { F03OpdClient } from '../../../components/features/F03OpdClient'
import { F03EvaluatorClient } from '../../../components/features/F03EvaluatorClient'
import { calculatePekpppScore } from '../../../core/domain/pekppp-calculator'
import { ShieldAlert, ArrowLeft } from 'lucide-react'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Metadata } from 'next'

export const revalidate = 0

export async function generateMetadata({
  params
}: {
  params: Promise<{ unitId: string }>
}): Promise<Metadata> {
  const { unitId } = await params
  const unit = await db.unit.findUnique({
    where: { id: unitId },
    select: { name: true }
  })
  if (!unit) return { title: 'Evaluasi Lokus - PEKPPP.ext' }
  return {
    title: `Evaluasi ${unit.name} - PEKPPP.ext`
  }
}

export default async function EvaluasiUnitPage({
  params,
  searchParams
}: {
  params: Promise<{ unitId: string }>
  searchParams?: Promise<{ tahun?: string }>
}) {
  const { unitId } = await params
  const resolvedSearchParams = await searchParams
  const queryYear = resolvedSearchParams?.tahun ? parseInt(resolvedSearchParams.tahun, 10) : undefined

  const access = await canAccessUnitEvaluation(unitId, queryYear)

  if (!access.allowed) {
    if (access.reason === 'NOT_LOGGED_IN') redirect(`/login?redirect=/evaluasi/${unitId}`)
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-5">
        <div className="w-14 h-14 rounded-full bg-[#fef2f2] border border-[#fca5a5] text-[#991b1b] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#090c1d] tracking-[-0.03em]">Akses Dibatasi</h1>
          <p className="text-xs text-[#646464] mt-2 leading-relaxed">
            Akun <strong>{access.user?.email}</strong> tidak memiliki hak akses untuk Lokus ini. Hubungi Super Admin
            untuk penautan akun.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-xs">
          <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
        </Link>
      </div>
    )
  }

  const evaluation = await getEvaluationDetailsAction(unitId, queryYear)
  if (!evaluation) return <div className="p-8 text-center text-[#838383] text-sm">Evaluasi unit tidak ditemukan.</div>

  const [f03Data, evidenceOverviewRes, slotRules] = await Promise.all([
    getF03DataAction(evaluation.id),
    getAspectEvidenceOverviewAction(evaluation.id),
    getEvidenceSlotsRulesConfig()
  ])
  const activePeriod = await db.evaluationPeriod.findFirst({ where: { isOpen: true } })
  const isPeriodOpen = activePeriod?.year === evaluation.year

  const { getPeriodTimeline } = await import('../../../services/period-window-service')
  const timelineResult = await getPeriodTimeline(evaluation.year)
  const isF01Editable = isPeriodOpen && timelineResult.effectivePermissions.canFillF01
  const isEvidenceEditable = isPeriodOpen && timelineResult.effectivePermissions.canUploadEvidence
  const isF03Open = isPeriodOpen && timelineResult.effectivePermissions.canFillF03

  const incompleteAspectsCount =
    evidenceOverviewRes.success && evidenceOverviewRes.overview
      ? evidenceOverviewRes.overview.filter((a) => !a.isComplete).length
      : 6

  const calculationInputs = evaluation.scores.map((s) => ({
    indicatorNumber: s.indicator.indicatorNumber,
    aspectCode: s.indicator.aspect.code,
    score: s.score,
    maxScore: s.indicator.maxScore,
    indicatorWeight: s.indicator.indicatorWeight,
    aspectWeight: s.indicator.aspect.aspectWeight,
    isSupplementary: s.indicator.isSupplementary
  }))
  const calculation = calculatePekpppScore(calculationInputs)

  const isEvaluatorOrAdmin = access.user?.role === 'SUPER_ADMIN' || access.user?.role === 'EVALUATOR'
  const effectiveWorkspaceRole = isEvaluatorOrAdmin ? 'SUPER_ADMIN' : 'OPD'

  // Pastikan field AI hanya dikirimkan ke Evaluator / SUPER_ADMIN
  const sanitizedScores = evaluation.scores.map((s: any) => {
    if (isEvaluatorOrAdmin) return s
    // OPD / Lokus: Hapus seluruh informasi & rekomendasi AI
    const { aiSuggestedScore, aiConfidence, aiConfidenceReason, aiCriticalAudit, aiWeaknessNotes, aiVerificationTips, ...rest } = s
    return rest
  })

  return (
    <div className="space-y-4 min-w-0 max-w-full overflow-x-clip">
      {/* Breadcrumbs */}
      <Breadcrumb
        showBackOnFirst
        items={[
          {
            label:
              access.user?.role === 'OPD'
                ? 'Dashboard OPD'
                : access.user?.role === 'EVALUATOR'
                  ? `Dashboard Evaluator (${evaluation.year})`
                  : `Tahun Penilaian ${evaluation.year}`,
            href:
              access.user?.role === 'OPD'
                ? `/opd?tahun=${evaluation.year}&unitId=${unitId}`
                : access.user?.role === 'EVALUATOR'
                  ? `/evaluator?tahun=${evaluation.year}`
                  : `/admin/periode/${evaluation.year}`
          },
          { label: evaluation.unit.name }
        ]}
      />

      {/* Instant Client-Side Tab Switcher Wrapper */}
      <EvaluationTabWrapper
        f03Count={evaluation.f03Count}
        userRole={effectiveWorkspaceRole}
        incompleteAspectsCount={incompleteAspectsCount}
        evaluationId={evaluation.id}
        unitId={unitId}
        unitName={evaluation.unit.name}
        year={evaluation.year}
        f02Content={
          <EvaluationWorkspaceLayout
            scores={sanitizedScores as any}
            evaluationId={evaluation.id}
            unitId={unitId}
            unitName={evaluation.unit.name}
            calculation={calculation}
            userRole={effectiveWorkspaceRole}
            userId={access.user!.id}
            aspectNotes={evaluation.aspectNotes as any}
            aiEvaluatorNotes={isEvaluatorOrAdmin ? (evaluation.aiEvaluatorNotes as any) : null}
            isF01Editable={isF01Editable}
            isEvidenceEditable={isEvidenceEditable}
            slotRules={slotRules}
          />
        }
        f03Content={
          isEvaluatorOrAdmin ? (
            <F03EvaluatorClient
              unitId={unitId}
              unitName={evaluation.unit.name}
              targetQuota={f03Data.targetQuota}
              schema={f03Data.schema as any}
              respondents={f03Data.respondents as any}
              proofUrl={f03Data.evaluation.f03ProofUrl}
            />
          ) : (
            <F03OpdClient
              evaluationId={evaluation.id}
              unitId={unitId}
              unitName={evaluation.unit.name}
              targetQuota={f03Data.targetQuota}
              isPeriodOpen={isF03Open}
              schema={f03Data.schema as any}
              respondents={f03Data.respondents as any}
              initialProofUrl={f03Data.evaluation.f03ProofUrl}
              publicSurveyToken={f03Data.evaluation.publicSurveyToken}
              initialIsPublicSurveyOpen={f03Data.evaluation.isPublicSurveyOpen}
            />
          )
        }
      />
    </div>
  )
}
