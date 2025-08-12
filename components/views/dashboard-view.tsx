"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { ProductivityScore } from "@/components/analytics/productivity-score"
import { BrainDumpWidget } from "@/components/brain-dump/brain-dump-widget"
import { PomodoroTimer } from "@/components/time/pomodoro-timer"
import { useAnalytics } from "@/lib/hooks/use-analytics"
import { CheckCircle2, Clock, Target, TrendingUp, FolderOpen, Plus, Timer } from "lucide-react"

export function DashboardView() {
  const analytics = useAnalytics()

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
          <h1 className="text-3xl font-black font-montserrat text-gray-800">Command Your Chaos</h1>
          <p className="text-gray-600 mt-1">Welcome back! Here's your productivity overview.</p>
        </div>
        <div className="flex gap-3">
          <Button className="bg-violet-500 hover:bg-violet-600 text-white">
            <Plus className="h-4 w-4 mr-2" />
            New Task
          </Button>
          <Button variant="outline" className="border-gray-300 bg-transparent">
            <Timer className="h-4 w-4 mr-2" />
            Start Focus
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Tasks Today</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-violet-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{analytics.tasks.today}</div>
            <p className="text-xs text-gray-500">
              {analytics.tasks.completedToday} completed, {analytics.tasks.today - analytics.tasks.completedToday}{" "}
              remaining
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Completion Rate</CardTitle>
            <Target className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{Math.round(analytics.tasks.todayCompletionRate)}%</div>
            <Progress value={analytics.tasks.todayCompletionRate} className="mt-2 h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Focus Time</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{formatTime(analytics.time.todayFocusTime)}</div>
            <p className="text-xs text-gray-500">{analytics.time.todaySessions} pomodoro sessions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Productivity</CardTitle>
            <TrendingUp className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{analytics.productivity.score}%</div>
            <p className="text-xs text-gray-500">Overall score</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Projects */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-bold text-gray-800 flex items-center">
                <FolderOpen className="h-5 w-5 mr-2 text-violet-500" />
                Active Projects
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {analytics.projects.progress.slice(0, 3).map((project) => (
                <div key={project.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: project.color }} />
                      <span className="text-sm font-medium text-gray-700">{project.name}</span>
                    </div>
                    <span className="text-sm text-gray-500">{Math.round(project.progress)}%</span>
                  </div>
                  <Progress value={project.progress} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Eisenhower Matrix Quick View */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-bold text-gray-800">Priority Matrix</CardTitle>
              <CardDescription>Urgent vs Important breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="p-3 bg-red-50 rounded-lg">
                  <div className="text-lg font-bold text-red-600">
                    {analytics.tasks.matrixDistribution["urgent-important"]}
                  </div>
                  <div className="text-xs text-red-500">Urgent + Important</div>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg">
                  <div className="text-lg font-bold text-blue-600">
                    {analytics.tasks.matrixDistribution["not-urgent-important"]}
                  </div>
                  <div className="text-xs text-blue-500">Important</div>
                </div>
                <div className="p-3 bg-yellow-50 rounded-lg">
                  <div className="text-lg font-bold text-yellow-600">
                    {analytics.tasks.matrixDistribution["urgent-not-important"]}
                  </div>
                  <div className="text-xs text-yellow-500">Urgent</div>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="text-lg font-bold text-gray-600">
                    {analytics.tasks.matrixDistribution["not-urgent-not-important"]}
                  </div>
                  <div className="text-xs text-gray-500">Neither</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Productivity Score */}
          <ProductivityScore
            score={analytics.productivity.score}
            breakdown={{
              completionScore: analytics.productivity.completionScore,
              todayScore: analytics.productivity.todayScore,
              focusScore: analytics.productivity.focusScore,
              overdueScore: analytics.productivity.overdueScore,
            }}
          />

          {/* Pomodoro Timer */}
          <PomodoroTimer compact />

          {/* Brain Dump */}
          <BrainDumpWidget />
        </div>
      </div>
    </div>
  )
}
