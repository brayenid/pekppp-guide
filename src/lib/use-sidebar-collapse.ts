'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

const STORAGE_KEY = 'pekppp-sidebar-collapsed'
const SYNC_EVENT = 'pekppp-sidebar-collapse-sync'

export function useSidebarCollapse() {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const collapsedRef = useRef(isCollapsed)

  useEffect(() => {
    collapsedRef.current = isCollapsed
  }, [isCollapsed])

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved === 'true') {
        collapsedRef.current = true
        setIsCollapsed(true)
      }
    } catch {}

    const handleSync = (e: Event) => {
      const custom = e as CustomEvent<boolean>
      if (typeof custom.detail === 'boolean' && custom.detail !== collapsedRef.current) {
        collapsedRef.current = custom.detail
        setIsCollapsed(custom.detail)
      }
    }

    window.addEventListener(SYNC_EVENT, handleSync)
    return () => window.removeEventListener(SYNC_EVENT, handleSync)
  }, [])

  const setCollapsed = useCallback((next: boolean) => {
    collapsedRef.current = next
    setIsCollapsed(next)
    try {
      localStorage.setItem(STORAGE_KEY, String(next))
    } catch {}
    queueMicrotask(() => {
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }))
    })
  }, [])

  const toggleCollapse = useCallback(() => {
    const next = !collapsedRef.current
    setCollapsed(next)
  }, [setCollapsed])

  // Keyboard shortcut: Ctrl+B / Cmd+B (skip inside TipTap / contentEditable editors)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        const active = document.activeElement as HTMLElement | null
        if (active?.isContentEditable || active?.closest('[contenteditable="true"]')) {
          return
        }
        e.preventDefault()
        toggleCollapse()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleCollapse])

  return { isCollapsed, setCollapsed, toggleCollapse }
}
