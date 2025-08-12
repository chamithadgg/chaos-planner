"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TaskItem } from "@/components/tasks/task-item"
import { TaskCreationDialog } from "@/components/tasks/task-creation-dialog"
import { useTasks } from "@/lib/hooks/use-tasks"
import { Target, AlertCircle, Clock, Minus, Plus } from "lucide-react"
import type { Task } from "@/lib/types"

export function MatrixView() {
  const { getTasksByEisenhowerQuadrant } = useTasks()
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [selectedQuadrant, setSelectedQuadrant] = useState<Task["eisenhowerQuadrant"]>("urgent-important")

  const urgentImportant = getTasksByEisenhowerQuadrant("urgent-important")
  const notUrgentImportant = getTasksByEisenhowerQuadrant("not-urgent-important")
  const urgentNotImportant = getTasksByEisenhowerQuadrant("urgent-not-important")
  const notUrgentNotImportant = getTasksByEisenhowerQuadrant("not-urgent-not-important")

  const quadrants = [
    {
      id: "urgent-important" as const,
      title: "Do First",
      subtitle: "Urgent + Important",
      description: "Crisis, emergencies, deadline-driven projects",
      tasks: urgentImportant,
      icon: AlertCircle,
      color: "red",
      bgColor: "bg-red-50",
      borderColor: "border-red-200",
      textColor: "text-red-800",
      badgeColor: "bg-red-100 text-red-700",
    },
    {
      id: "not-urgent-important" as const,
      title: "Schedule",
      subtitle: "Important, Not Urgent",
      description: "Prevention, planning, development, relationships",
      tasks: notUrgentImportant,
      icon: Target,
      color: "blue",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
      textColor: "text-blue-800",
      badgeColor: "bg-blue-100 text-blue-700",
    },
    {
      id: "urgent-not-important" as const,
      title: "Delegate",
      subtitle: "Urgent, Not Important",
      description: "Interruptions, some calls, some emails",
      tasks: urgentNotImportant,
      icon: Clock,
      color: "yellow",
      bgColor: "bg-yellow-50",
      borderColor: "border-yellow-200",
      textColor: "text-yellow-800",
      badgeColor: "bg-yellow-100 text-yellow-700",
    },
    {
      id: "not-urgent-not-important" as const,
      title: "Eliminate",
      subtitle: "Neither Urgent nor Important",
      description: "Time wasters, some social media, excessive TV",
      tasks: notUrgentNotImportant,
      icon: Minus,
      color: "gray",
      bgColor: "bg-gray-50",
      borderColor: "border-gray-200",
      textColor: "text-gray-800",
      badgeColor: "bg-gray-100 text-gray-700",
    },
  ]

  const handleCreateTask = (quadrant: Task["eisenhowerQuadrant"]) => {
    setSelectedQuadrant(quadrant)
    setShowCreateTask(true)
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black font-montserrat text-gray-800">Eisenhower Matrix</h1>
          <p className="text-gray-600 mt-1">
            Decide fast: Organize tasks by urgency and importance to focus on what truly matters.
          </p>
        </div>
      </div>

      {/* Matrix Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {quadrants.map((quadrant) => {
          const Icon = quadrant.icon
          return (
            <Card key={quadrant.id} className="text-center">
              <CardContent className="p-4">
                <div
                  className={`w-12 h-12 rounded-full ${quadrant.bgColor} flex items-center justify-center mx-auto mb-2`}
                >
                  <Icon className={`h-6 w-6 ${quadrant.textColor}`} />
                </div>
                <div className="text-2xl font-bold text-gray-800">{quadrant.tasks.length}</div>
                <div className="text-sm font-medium text-gray-600">{quadrant.title}</div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Matrix Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {quadrants.map((quadrant) => {
          const Icon = quadrant.icon
          return (
            <Card key={quadrant.id} className={`${quadrant.bgColor} ${quadrant.borderColor}`}>
              <CardHeader>
                <CardTitle className={`text-lg font-bold ${quadrant.textColor} flex items-center justify-between`}>
                  <div className="flex items-center">
                    <Icon className="h-5 w-5 mr-2" />
                    {quadrant.title}
                    <Badge className={`ml-2 ${quadrant.badgeColor}`}>{quadrant.tasks.length}</Badge>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCreateTask(quadrant.id)}
                    className="bg-white hover:bg-gray-50"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </CardTitle>
                <div className="space-y-1">
                  <div className={`text-sm font-medium ${quadrant.textColor}`}>{quadrant.subtitle}</div>
                  <div className="text-xs text-gray-600">{quadrant.description}</div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 max-h-96 overflow-y-auto">
                {quadrant.tasks.length > 0 ? (
                  quadrant.tasks.map((task) => (
                    <div key={task.id} className="bg-white rounded-lg p-2">
                      <TaskItem task={task} />
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Icon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No tasks in this quadrant</p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCreateTask(quadrant.id)}
                      className="mt-2 bg-white hover:bg-gray-50"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Task
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Matrix Guidelines */}
      <Card className="bg-violet-50 border-violet-200">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-violet-800">How to Use the Matrix</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-3">
              <div>
                <h4 className="font-semibold text-red-700 mb-1">🔥 Do First (Urgent + Important)</h4>
                <p className="text-gray-600 text-xs">
                  Handle immediately. These are crises that need your attention now.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-blue-700 mb-1">📅 Schedule (Important, Not Urgent)</h4>
                <p className="text-gray-600 text-xs">Plan time for these. They're important for long-term success.</p>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <h4 className="font-semibold text-yellow-700 mb-1">👥 Delegate (Urgent, Not Important)</h4>
                <p className="text-gray-600 text-xs">
                  Let others handle these if possible. They're urgent but not critical for you.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700 mb-1">🗑️ Eliminate (Neither)</h4>
                <p className="text-gray-600 text-xs">
                  Consider removing these activities. They don't add value to your goals.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <TaskCreationDialog open={showCreateTask} onOpenChange={setShowCreateTask} />
    </div>
  )
}
