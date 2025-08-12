"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProductivityChart } from "@/components/analytics/productivity-chart"
import { FocusTimeChart } from "@/components/analytics/focus-time-chart"
import { ProductivityScore } from "@/components/analytics/productivity-score"
import { useAnalytics } from "@/lib/hooks/use-analytics"
import { storageManager } from "@/lib/storage"
import { useAuth } from "@/lib/hooks/use-auth"
import { Download, Clock, CheckCircle2, AlertTriangle, Calendar, FolderOpen } from "lucide-react"

export function ReportsView() {
  const { user } = useAuth()
  const analytics = useAnalytics()

  const handleExportData = () => {
    if (!user) return

    const data = storageManager.exportUserData(user.id)
    const blob = new Blob([data], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `chaos-planner-export-${new Date().toISOString().split("T")[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black font-montserrat text-gray-800">Analytics & Reports</h1>
          <p className="text-gray-600 mt-1">Track your productivity and gain insights into your work patterns.</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={handleExportData} variant="outline" className="border-gray-300 bg-transparent">
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Total Tasks</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-violet-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{analytics.tasks.total}</div>
            <p className="text-xs text-gray-500">
              {analytics.tasks.completed} completed (
              {analytics.tasks.total > 0 ? Math.round((analytics.tasks.completed / analytics.tasks.total) * 100) : 0}
              %)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Today's Progress</CardTitle>
            <Calendar className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{analytics.tasks.completedToday}</div>
            <p className="text-xs text-gray-500">
              {analytics.tasks.today} scheduled ({Math.round(analytics.tasks.todayCompletionRate)}% complete)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Focus Time</CardTitle>
            <Clock className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{formatTime(analytics.time.todayFocusTime)}</div>
            <p className="text-xs text-gray-500">{analytics.time.todaySessions} sessions today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Overdue Tasks</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{analytics.tasks.overdue}</div>
            <p className="text-xs text-gray-500">Need immediate attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Analytics */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="time">Time & Focus</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <ProductivityScore
                score={analytics.productivity.score}
                breakdown={{
                  completionScore: analytics.productivity.completionScore,
                  todayScore: analytics.productivity.todayScore,
                  focusScore: analytics.productivity.focusScore,
                  overdueScore: analytics.productivity.overdueScore,
                }}
              />
            </div>
            <div className="lg:col-span-2 space-y-6">
              <ProductivityChart
                data={analytics.tasks.weeklyData}
                title="Weekly Task Completion"
                description="Tasks completed each day this week"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-bold text-gray-800">Priority Distribution</CardTitle>
                <CardDescription>Current tasks by priority level</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(analytics.tasks.priorityDistribution).map(([priority, count]) => (
                  <div key={priority} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge
                        className={
                          priority === "urgent"
                            ? "bg-red-100 text-red-700"
                            : priority === "high"
                              ? "bg-orange-100 text-orange-700"
                              : priority === "medium"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-gray-100 text-gray-700"
                        }
                      >
                        {priority}
                      </Badge>
                    </div>
                    <span className="font-semibold text-gray-800">{count}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-bold text-gray-800">Eisenhower Matrix</CardTitle>
                <CardDescription>Tasks by urgency and importance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(analytics.tasks.matrixDistribution).map(([quadrant, count]) => {
                  const labels = {
                    "urgent-important": "Urgent + Important",
                    "not-urgent-important": "Important",
                    "urgent-not-important": "Urgent",
                    "not-urgent-not-important": "Neither",
                  }
                  const colors = {
                    "urgent-important": "bg-red-100 text-red-700",
                    "not-urgent-important": "bg-blue-100 text-blue-700",
                    "urgent-not-important": "bg-yellow-100 text-yellow-700",
                    "not-urgent-not-important": "bg-gray-100 text-gray-700",
                  }
                  return (
                    <div key={quadrant} className="flex items-center justify-between">
                      <Badge className={colors[quadrant as keyof typeof colors]}>
                        {labels[quadrant as keyof typeof labels]}
                      </Badge>
                      <span className="font-semibold text-gray-800">{count}</span>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="tasks" className="space-y-6">
          <ProductivityChart
            data={analytics.tasks.weeklyData}
            title="Task Completion Trend"
            description="Daily task completion over the past week"
          />
        </TabsContent>

        <TabsContent value="projects" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-gray-600">Active Projects</CardTitle>
                <FolderOpen className="h-4 w-4 text-violet-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-800">{analytics.projects.active}</div>
                <p className="text-xs text-gray-500">{analytics.projects.withTasks} have tasks</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-bold text-gray-800">Project Progress</CardTitle>
              <CardDescription>Completion status of your active projects</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {analytics.projects.progress.slice(0, 10).map((project) => (
                <div key={project.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: project.color }} />
                      <span className="font-medium text-gray-800">{project.name}</span>
                    </div>
                    <div className="text-sm text-gray-600">
                      {project.completedTasks}/{project.totalTasks} ({Math.round(project.progress)}%)
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="h-2 rounded-full"
                      style={{
                        backgroundColor: project.color,
                        width: `${project.progress}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="time" className="space-y-6">
          <FocusTimeChart
            data={analytics.time.weeklyFocusData}
            title="Focus Time Trend"
            description="Daily focus time over the past week"
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
