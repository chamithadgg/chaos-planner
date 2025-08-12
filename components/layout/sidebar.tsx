"use client"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Calendar,
  FolderOpen,
  Target,
  Focus,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Plus,
  Brain,
} from "lucide-react"
import type { ViewMode } from "@/lib/types"

interface SidebarProps {
  currentView: ViewMode
  onViewChange: (view: ViewMode) => void
  collapsed: boolean
  onToggleCollapse: () => void
}

const navigationItems = [
  { id: "dashboard" as ViewMode, label: "Dashboard", icon: LayoutDashboard },
  { id: "today" as ViewMode, label: "Today", icon: Calendar },
  { id: "projects" as ViewMode, label: "Projects", icon: FolderOpen },
  { id: "matrix" as ViewMode, label: "Matrix", icon: Target },
  { id: "focus" as ViewMode, label: "Focus", icon: Focus },
  { id: "reports" as ViewMode, label: "Reports", icon: BarChart3 },
]

export function Sidebar({ currentView, onViewChange, collapsed, onToggleCollapse }: SidebarProps) {
  return (
    <div
      className={cn(
        "h-screen bg-white border-r border-gray-200 flex flex-col transition-all duration-300",
        collapsed ? "w-16" : "w-64",
      )}
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        {!collapsed && <h1 className="text-lg font-black font-montserrat text-gray-800">Chaos Planner</h1>}
        <Button variant="ghost" size="sm" onClick={onToggleCollapse} className="h-8 w-8 p-0 hover:bg-gray-100">
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      {/* Quick Actions */}
      <div className="p-4 border-b border-gray-200">
        <Button
          className={cn(
            "w-full bg-violet-500 hover:bg-violet-600 text-white font-semibold",
            collapsed ? "px-0" : "px-4",
          )}
          size={collapsed ? "sm" : "default"}
        >
          <Plus className="h-4 w-4" />
          {!collapsed && <span className="ml-2">Quick Add</span>}
        </Button>
        {!collapsed && (
          <Button variant="outline" className="w-full mt-2 border-gray-300 hover:bg-gray-50 bg-transparent">
            <Brain className="h-4 w-4 mr-2" />
            Brain Dump
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <div className="space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon
            const isActive = currentView === item.id

            return (
              <Button
                key={item.id}
                variant={isActive ? "default" : "ghost"}
                className={cn(
                  "w-full justify-start font-medium",
                  collapsed ? "px-2" : "px-3",
                  isActive ? "bg-violet-500 text-white hover:bg-violet-600" : "text-gray-700 hover:bg-gray-100",
                )}
                onClick={() => onViewChange(item.id)}
              >
                <Icon className="h-4 w-4" />
                {!collapsed && <span className="ml-3">{item.label}</span>}
              </Button>
            )
          })}
        </div>
      </nav>

      {/* Settings */}
      <div className="p-4 border-t border-gray-200">
        <Button
          variant="ghost"
          className={cn("w-full justify-start text-gray-700 hover:bg-gray-100", collapsed ? "px-2" : "px-3")}
          onClick={() => onViewChange("dashboard")}
        >
          <Settings className="h-4 w-4" />
          {!collapsed && <span className="ml-3">Settings</span>}
        </Button>
      </div>
    </div>
  )
}
