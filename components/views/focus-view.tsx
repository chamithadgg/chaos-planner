"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { PomodoroTimer } from "@/components/time/pomodoro-timer"
import { TaskItem } from "@/components/tasks/task-item"
import { useTasks } from "@/lib/hooks/use-tasks"
import { usePomodoro } from "@/lib/hooks/use-pomodoro"
import { Focus, Target, Clock, CheckCircle2, Minimize2, Maximize2 } from "lucide-react"
import { cn } from "@/lib/utils"

export function FocusView() {
  const { getTodayTasks } = useTasks()
  const { getTodaySessions, getTotalFocusTime, completedSessions } = usePomodoro()
  const [isMinimalMode, setIsMinimalMode] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState<string>("")

  const todayTasks = getTodayTasks()
  const urgentImportantTasks = todayTasks.filter((task) => task.eisenhowerQuadrant === "urgent-important")
  const focusTime = getTotalFocusTime()
  const todaySessions = getTodaySessions()

  const formatFocusTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
  }

  if (isMinimalMode) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-6">
        <div className="w-full max-w-2xl space-y-8">
          <div className="text-center">
            <h1 className="text-4xl font-black font-montserrat mb-2">Focus Mode</h1>
            <p className="text-gray-400">Eliminate distractions and stay in the zone</p>
          </div>

          <PomodoroTimer taskId={selectedTaskId} />

          <div className="flex justify-center">
            <Button
              variant="outline"
              onClick={() => setIsMinimalMode(false)}
              className="bg-transparent border-gray-600 text-gray-300 hover:bg-gray-800"
            >
              <Maximize2 className="h-4 w-4 mr-2" />
              Exit Focus Mode
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black font-montserrat text-gray-800">Focus Mode</h1>
          <p className="text-gray-600 mt-1">
            Eliminate distractions and maximize your productivity with focused work sessions.
          </p>
        </div>
        <div className="flex gap-3">
          <Button onClick={() => setIsMinimalMode(true)} className="bg-violet-500 hover:bg-violet-600 text-white">
            <Minimize2 className="h-4 w-4 mr-2" />
            Enter Focus Mode
          </Button>
        </div>
      </div>

      {/* Focus Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Today's Focus</CardTitle>
            <Clock className="h-4 w-4 text-violet-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{formatFocusTime(focusTime)}</div>
            <p className="text-xs text-gray-500">{todaySessions.length} sessions completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Pomodoros</CardTitle>
            <Target className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{completedSessions}</div>
            <p className="text-xs text-gray-500">Work sessions today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Priority Tasks</CardTitle>
            <Focus className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{urgentImportantTasks.length}</div>
            <p className="text-xs text-gray-500">Urgent + Important</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Completion Rate</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">
              {todayTasks.length > 0
                ? Math.round((todayTasks.filter((t) => t.status === "completed").length / todayTasks.length) * 100)
                : 0}
              %
            </div>
            <p className="text-xs text-gray-500">Tasks completed today</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Focus Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pomodoro Timer */}
        <div className="lg:col-span-1">
          <PomodoroTimer taskId={selectedTaskId} />
        </div>

        {/* Priority Tasks */}
        <div className="lg:col-span-2 space-y-6">
          {/* Urgent + Important Tasks */}
          {urgentImportantTasks.length > 0 && (
            <Card className="border-red-200 bg-red-50">
              <CardHeader>
                <CardTitle className="text-lg font-bold text-red-800 flex items-center">
                  <Target className="h-5 w-5 mr-2" />
                  Focus on These First
                  <Badge className="ml-2 bg-red-100 text-red-700">{urgentImportantTasks.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {urgentImportantTasks.map((task) => (
                  <div
                    key={task.id}
                    className={cn(
                      "p-2 rounded cursor-pointer transition-colors",
                      selectedTaskId === task.id ? "bg-red-200" : "hover:bg-red-100",
                    )}
                    onClick={() => setSelectedTaskId(task.id)}
                  >
                    <TaskItem task={task} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Other Today Tasks */}
          {todayTasks.filter((t) => t.eisenhowerQuadrant !== "urgent-important").length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-bold text-gray-800 flex items-center">
                  <Focus className="h-5 w-5 mr-2 text-violet-500" />
                  Other Tasks for Today
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {todayTasks
                  .filter((t) => t.eisenhowerQuadrant !== "urgent-important")
                  .slice(0, 5)
                  .map((task) => (
                    <div
                      key={task.id}
                      className={cn(
                        "p-2 rounded cursor-pointer transition-colors",
                        selectedTaskId === task.id ? "bg-violet-100" : "hover:bg-gray-50",
                      )}
                      onClick={() => setSelectedTaskId(task.id)}
                    >
                      <TaskItem task={task} />
                    </div>
                  ))}
              </CardContent>
            </Card>
          )}

          {/* Empty State */}
          {todayTasks.length === 0 && (
            <Card className="text-center py-12">
              <CardContent>
                <Focus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-800 mb-2">No tasks scheduled for today</h3>
                <p className="text-gray-600 mb-4">
                  Schedule some tasks for today to make the most of your focus sessions.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Focus Tips */}
      <Card className="bg-violet-50 border-violet-200">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-violet-800 flex items-center">
            <Focus className="h-5 w-5 mr-2" />
            Focus Tips
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-violet-700">
            <div>
              <h4 className="font-semibold mb-1">Before Starting:</h4>
              <ul className="space-y-1 text-xs">
                <li>• Turn off notifications</li>
                <li>• Clear your workspace</li>
                <li>• Have water nearby</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-1">During Focus:</h4>
              <ul className="space-y-1 text-xs">
                <li>• Work on one task only</li>
                <li>• Take breaks seriously</li>
                <li>• Note distracting thoughts</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
