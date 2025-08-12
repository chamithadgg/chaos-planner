"use client"

import { useState } from "react"
import { AuthProvider, useAuth } from "@/lib/hooks/use-auth"
import { LoginForm } from "@/components/auth/login-form"
import { MainLayout } from "@/components/layout/main-layout"
import { DashboardView } from "@/components/views/dashboard-view"
import { TodayView } from "@/components/views/today-view"
import { ProjectsView } from "@/components/views/projects-view"
import { FocusView } from "@/components/views/focus-view"
import { MatrixView } from "@/components/views/matrix-view"
import { ReportsView } from "@/components/views/reports-view"
import type { ViewMode } from "@/lib/types"

function AppContent() {
  const { user, isLoading } = useAuth()
  const [currentView, setCurrentView] = useState<ViewMode>("dashboard")

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading your chaos management hub...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <LoginForm />
  }

  const renderCurrentView = () => {
    switch (currentView) {
      case "dashboard":
        return <DashboardView />
      case "today":
        return <TodayView />
      case "projects":
        return <ProjectsView />
      case "matrix":
        return <MatrixView />
      case "focus":
        return <FocusView />
      case "reports":
        return <ReportsView />
      default:
        return <DashboardView />
    }
  }

  return (
    <MainLayout currentView={currentView} onViewChange={setCurrentView}>
      {renderCurrentView()}
    </MainLayout>
  )
}

export default function HomePage() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
