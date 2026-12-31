// src/services/auth-guard.ts
// Authorization & Role Guard Service Layer
import { getCurrentUserAction } from '../actions/auth-actions'
import { db } from './db'
import { redirect } from 'next/navigation'

/**
 * Memverifikasi apakah sesi pengguna yang aktif memiliki peran SUPER_ADMIN.
 * - Mengarahkan ke `/login` jika pengguna belum login.
 * - Mengarahkan ke halaman utama dengan error forbidden jika pengguna bukan SUPER_ADMIN.
 * @returns Pengguna terautentikasi dengan hak akses SUPER_ADMIN.
 */
export async function requireSuperAdmin() {
  const user = await getCurrentUserAction()
  if (!user) {
    redirect('/login?error=unauthorized')
  }
  if (user.role !== 'SUPER_ADMIN') {
    redirect('/?error=forbidden')
  }
  return user
}

/**
 * Memvalidasi apakah terdapat sesi pengguna yang sedang login.
 * - Mengarahkan ke `/login` jika sesi tidak ditemukan atau kedaluwarsa.
 * @returns Data pengguna yang sedang login.
 */
export async function requireAuth() {
  const user = await getCurrentUserAction()
  if (!user) {
    redirect('/login?error=unauthorized')
  }
  return user
}

/**
 * Memverifikasi apakah sesi pengguna yang aktif memiliki peran EVALUATOR atau SUPER_ADMIN.
 */
export async function requireEvaluatorOrAdmin() {
  const user = await getCurrentUserAction()
  if (!user) {
    redirect('/login?error=unauthorized')
  }
  if (user.role !== 'EVALUATOR' && user.role !== 'SUPER_ADMIN') {
    redirect('/?error=forbidden')
  }
  return user
}

/**
 * Memeriksa izin akses pengguna ke evaluasi suatu unit lokus tertentu (dan tahun tertentu untuk Evaluator).
 * - SUPER_ADMIN diizinkan mengakses dan mengevaluasi seluruh unit tanpa batasan.
 * - EVALUATOR hanya diizinkan mengakses unit yang ditugaskan kepadanya pada tahun tersebut (`EvaluatorAssignment`).
 * - Pengguna OPD hanya diizinkan mengakses unit yang ditugaskan ke akun mereka (`UserUnit`).
 * @param unitId ID unit lokus yang akan diakses.
 * @param year Tahun evaluasi opsional (untuk pengecekan jatah Evaluator per tahun).
 * @returns Status akses `{ allowed: boolean, reason?: string, user?: any }`.
 */
export async function canAccessUnitEvaluation(unitId: string, year?: number) {
  const user = await getCurrentUserAction()
  if (!user) {
    return { allowed: false, reason: 'NOT_LOGGED_IN' }
  }

  // Super Admin can access and evaluate any unit
  if (user.role === 'SUPER_ADMIN') {
    return { allowed: true, user }
  }

  // Evaluator can only access units assigned to them for that year (or any year if year omitted)
  if (user.role === 'EVALUATOR') {
    const assignment = year
      ? await db.evaluatorAssignment.findUnique({
          where: {
            userId_unitId_year: {
              userId: user.id,
              unitId,
              year
            }
          }
        })
      : await db.evaluatorAssignment.findFirst({
          where: {
            userId: user.id,
            unitId
          }
        })

    if (!assignment) {
      return { allowed: false, reason: 'UNIT_NOT_ASSIGNED', user }
    }

    return { allowed: true, user }
  }

  // OPD user can only access units bound to their account
  const binding = await db.userUnit.findUnique({
    where: {
      userId_unitId: {
        userId: user.id,
        unitId
      }
    }
  })

  if (!binding) {
    return { allowed: false, reason: 'UNIT_NOT_ASSIGNED', user }
  }

  return { allowed: true, user }
}
