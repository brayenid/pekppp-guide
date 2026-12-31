'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

const STORAGE_KEY = 'pekppp-sidebar-collapsed'
const SYNC_EVENT = 'pekppp-sidebar-collapse-sync'

// Singleton module-level state & global shortcut registration
// Mencegah Ctrl+B dieksekusi berkali-kali saat banyak komponen (Sidebar, Header, Layout)
// memanggil useSidebarCollapse() secara bersamaan.
let globalCollapsed = false
let isInitialized = false
let mountedSubscribers = 0
let globalKeydownAttached = false

function readInitialCollapsed(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function broadcastCollapsed(next: boolean) {
  globalCollapsed = next
  try {
    localStorage.setItem(STORAGE_KEY, String(next))
  } catch {}
  window.dispatchEvent(new CustomEvent<boolean>(SYNC_EVENT, { detail: next }))
}

function handleGlobalKeyDown(e: KeyboardEvent) {
  if (e.repeat || e.altKey || e.shiftKey) return
  if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'b' || e.code === 'KeyB')) {
    const active = document.activeElement as HTMLElement | null
    if (
      active?.isContentEditable ||
      active?.closest('[contenteditable="true"]')
    ) {
      return
    }
    e.preventDefault()
    broadcastCollapsed(!globalCollapsed)
  }
}

export function useSidebarCollapse() {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const collapsedRef = useRef(isCollapsed)

  useEffect(() => {
    if (!isInitialized) {
      globalCollapsed = readInitialCollapsed()
      isInitialized = true
    }

    collapsedRef.current = globalCollapsed
    setIsCollapsed(globalCollapsed)

    const handleSync = (e: Event) => {
      const custom = e as CustomEvent<boolean>
      if (typeof custom.detail === 'boolean' && custom.detail !== collapsedRef.current) {
        collapsedRef.current = custom.detail
        setIsCollapsed(custom.detail)
      }
    }

    window.addEventListener(SYNC_EVENT, handleSync)

    mountedSubscribers += 1
    if (!globalKeydownAttached) {
      window.addEventListener('keydown', handleGlobalKeyDown)
      globalKeydownAttached = true
    }

    return () => {
      window.removeEventListener(SYNC_EVENT, handleSync)
      mountedSubscribers = Math.max(0, mountedSubscribers - 1)
      if (mountedSubscribers === 0 && globalKeydownAttached) {
        window.removeEventListener('keydown', handleGlobalKeyDown)
        globalKeydownAttached = false
      }
    }
  }, [])

  const setCollapsed = useCallback((next: boolean) => {
    collapsedRef.current = next
    setIsCollapsed(next)
    broadcastCollapsed(next)
  }, [])

  const toggleCollapse = useCallback(() => {
    broadcastCollapsed(!globalCollapsed)
  }, [])

  return { isCollapsed, setCollapsed, toggleCollapse }
}
