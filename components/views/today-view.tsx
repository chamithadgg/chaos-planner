"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { TaskItem } from "@/components/tasks/task-item"
import { TaskCreationDialog } from "@/components/tasks/task-creation-dialog"
import { useTasks } from "@/lib/hooks/use-tasks"
import { Plus, Calendar, Target, Clock, CheckCircle2, Focus, Brain } from "lucide-react"

export function TodayView() {
  const { getTodayTasks, tasks } = useTasks()
  const [showCreateTask, setShowCreateTask] = useState(false)

  const todayTasks = getTodayTasks()
  const completedToday = todayTasks.filter((task) => task.status === "completed").length
  const totalToday = todayTasks.length
  const completionRate = totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0

  const urgentImportant = todayTasks.filter((task) => task.eisenhowerQuadrant === "urgent-important")
  const important = todayTasks.filter((task) => task.eisenhowerQuadrant === "not-urgent-important")
  const urgent = todayTasks.filter((task) => task.eisenhowerQuadrant === "urgent-not-important")

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black font-montserrat text-gray-800">Today's Focus</h1>
          <p className="text-gray-600 mt-1">Stay in the zone — your next break is in 15 minutes.</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={() => setShowCreateTask(true)} className="bg-violet-500 hover:bg-violet-600 text-white">
            <Plus className="h-4 w-4 mr-2" />
            Add Task
          </Button>
          <Button variant="outline" className="border-gray-300 bg-transparent">
            <Focus className="h-4 w-4 mr-2" />
            Focus Mode
          </Button>
          <Button variant="outline" className="border-gray-300 bg-transparent">
            <Brain className="h-4 w-4 mr-2" />
            Brain Dump
          </Button>
        </div>
      </div>

      {/* Today's Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Today's Tasks</CardTitle>
            <Calendar className="h-4 w-4 text-violet-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{totalToday}</div>
            <p className="text-xs text-gray-500">
              {completedToday} completed, {totalToday - completedToday} remaining
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Completion Rate</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{completionRate}%</div>
            <Progress value={completionRate} className="mt-2 h-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Urgent + Important</CardTitle>
            <Target className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{urgentImportant.length}</div>
            <p className="text-xs text-gray-500">Needs immediate attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Focus Time</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">0h</div>
            <p className="text-xs text-gray-500">Start your first pomodoro</p>
          </CardContent>
        </Card>
      </div>

      {/* Priority Sections */}
      <div className="space-y-6">
        {/* Urgent + Important */}
        {urgentImportant.length > 0 && (
          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-red-800 flex items-center">
                <Target className="h-5 w-5 mr-2" />
                Urgent + Important
                <Badge className="ml-2 bg-red-100 text-red-700">{urgentImportant.length}</Badge>
              </CardTitle>
              <CardDescription className="text-red-600">
                These tasks need your immediate attention. Handle them first.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {urgentImportant.map((task) => (
                <TaskItem key={task.id} task={task} />
              ))}
            </CardContent>
          </Card>
        )}

        {/* Important (Not Urgent) */}
        {important.length > 0 && (
          <Card className="border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-blue-800 flex items-center">
                <Target className="h-5 w-5 mr-2" />
                Important
                <Badge className="ml-2 bg-blue-100 text-blue-700">{important.length}</Badge>
              </CardTitle>
              <CardDescription className="text-blue-600">
                Schedule time for these important tasks to prevent them from becoming urgent.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {important.map((task) => (
                <TaskItem key={task.id} task={task} />
              ))}
            </CardContent>
          </Card>
        )}

        {/* Urgent (Not Important) */}
        {urgent.length > 0 && (
          <Card className="border-yellow-200 bg-yellow-50">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-yellow-800 flex items-center">
                <Clock className="h-5 w-5 mr-2" />
                Urgent
                <Badge className="ml-2 bg-yellow-100 text-yellow-700">{urgent.length}</Badge>
              </CardTitle>
              <CardDescription className="text-yellow-600">
                Handle quickly or delegate these tasks if possible.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {urgent.map((task) => (
                <TaskItem key={task.id} task={task} />
              ))}
            </CardContent>
          </Card>
        )}

        {/* All Other Today Tasks */}
        {todayTasks.filter(
          (task) =>
            task.eisenhowerQuadrant === "not-urgent-not-important" ||
            !["urgent-important", "not-urgent-important", "urgent-not-important"].includes(task.eisenhowerQuadrant),
        ).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-bold text-gray-800 flex items-center">
                <Calendar className="h-5 w-5 mr-2 text-violet-500" />
                Other Tasks
              </CardTitle>
              <CardDescription>Additional tasks scheduled for today</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {todayTasks
                .filter(
                  (task) =>
                    task.eisenhowerQuadrant === "not-urgent-not-important" ||
                    !["urgent-important", "not-urgent-important", "urgent-not-important"].includes(
                      task.eisenhowerQuadrant,
                    ),
                )
                .map((task) => (
                  <TaskItem key={task.id} task={task} />
                ))}
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {totalToday === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-800 mb-2">No plans yet</h3>
              <p className="text-gray-600 mb-4">Start your first task and bring order to your ideas.</p>
              <Button onClick={() => setShowCreateTask(true)} className="bg-violet-500 hover:bg-violet-600 text-white">
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Task
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      <TaskCreationDialog open={showCreateTask} onOpenChange={setShowCreateTask} />
    </div>
  )
}
