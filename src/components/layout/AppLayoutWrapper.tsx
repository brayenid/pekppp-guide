'use client'

import { usePathname } from 'next/navigation'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { HeaderProvider } from './HeaderContext'

export function AppLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isPublicSurvey = pathname?.startsWith('/survei')
  const isSharedEvidence = pathname?.startsWith('/shared')
  const isDashboard = pathname?.startsWith('/admin') || pathname?.startsWith('/opd')
  const isEvaluation = pathname?.startsWith('/evaluasi')
  const isHome = pathname === '/'

  const isLogin = pathname === '/login'

  if (isPublicSurvey || isSharedEvidence || isLogin) {
    return (
      <div className="sumopod-public min-h-screen w-full flex flex-col">
        {children}
      </div>
    )
  }

  // Dashboard layout (/admin & /opd) uses an integrated 2-column shell (untouched)
  if (isDashboard) {
    return (
      <HeaderProvider>
        {children}
      </HeaderProvider>
    )
  }

  // Focused evaluation screens (/evaluasi) keep their existing look
  if (isEvaluation) {
    return (
      <HeaderProvider>
        <Navbar />
        <main className="flex-1 w-full min-w-0 max-w-full overflow-x-clip pt-20 sm:pt-24 pb-12 max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8">
          {children}
        </main>
      </HeaderProvider>
    )
  }

  return (
    <HeaderProvider>
      <div className="sumopod-public min-h-screen w-full flex flex-col">
        <Navbar />
        <main className={`flex-1 w-full min-w-0 max-w-full overflow-x-clip ${isHome ? '' : 'pt-24 sm:pt-28 pb-16 max-w-[1280px] mx-auto px-5 sm:px-8 2xl:px-0'}`}>
          {children}
        </main>
        <Footer />
      </div>
    </HeaderProvider>
  )
}
