"use client"

import type React from "react"

import { useState } from "react"
import { Sidebar } from "./sidebar"
import type { ViewMode } from "@/lib/types"

interface MainLayoutProps {
  children: React.ReactNode
  currentView: ViewMode
  onViewChange: (view: ViewMode) => void
}

export function MainLayout({ children, currentView, onViewChange }: MainLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar
        currentView={currentView}
        onViewChange={onViewChange}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <main className="flex-1 overflow-hidden">
        <div className="h-full overflow-auto">{children}</div>
      </main>
    </div>
  )
}
