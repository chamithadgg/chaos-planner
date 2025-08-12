"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { usePomodoro } from "@/lib/hooks/use-pomodoro"
import { useTasks } from "@/lib/hooks/use-tasks"
import { Play, Pause, Square, RotateCcw, Timer, Coffee, Clock } from "lucide-react"
import { cn } from "@/lib/utils"

interface PomodoroTimerProps {
  taskId?: string
  compact?: boolean
}

export function PomodoroTimer({ taskId, compact = false }: PomodoroTimerProps) {
  const {
    isActive,
    isPaused,
    timeLeft,
    sessionType,
    completedSessions,
    settings,
    startSession,
    pauseSession,
    resumeSession,
    stopSession,
    resetTimer,
    setSessionType,
    formatTime,
  } = usePomodoro()

  const { tasks } = useTasks()
  const [selectedTaskId, setSelectedTaskId] = useState(taskId || "defaultTaskId")

  const totalDuration = (() => {
    switch (sessionType) {
      case "work":
        return settings.workDuration * 60
      case "short-break":
        return settings.shortBreakDuration * 60
      case "long-break":
        return settings.longBreakDuration * 60
      default:
        return settings.workDuration * 60
    }
  })()

  const progress = ((totalDuration - timeLeft) / totalDuration) * 100

  const sessionTypeConfig = {
    work: {
      label: "Focus Time",
      icon: Timer,
      color: "text-red-600",
      bgColor: "bg-red-50",
      borderColor: "border-red-200",
    },
    "short-break": {
      label: "Short Break",
      icon: Coffee,
      color: "text-green-600",
      bgColor: "bg-green-50",
      borderColor: "border-green-200",
    },
    "long-break": {
      label: "Long Break",
      icon: Clock,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
    },
  }

  const config = sessionTypeConfig[sessionType]
  const Icon = config.icon

  const handleStart = () => {
    startSession(selectedTaskId || taskId)
  }

  const handlePauseResume = () => {
    if (isPaused) {
      resumeSession()
    } else {
      pauseSession()
    }
  }

  if (compact) {
    return (
      <Card className={cn("w-full", config.bgColor, config.borderColor)}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Icon className={cn("h-5 w-5", config.color)} />
              <div>
                <div className="text-2xl font-bold font-mono">{formatTime(timeLeft)}</div>
                <div className={cn("text-sm font-medium", config.color)}>{config.label}</div>
              </div>
            </div>
            <div className="flex gap-2">
              {!isActive ? (
                <Button size="sm" onClick={handleStart} className="bg-violet-500 hover:bg-violet-600">
                  <Play className="h-4 w-4" />
                </Button>
              ) : (
                <>
                  <Button size="sm" variant="outline" onClick={handlePauseResume}>
                    {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  </Button>
                  <Button size="sm" variant="outline" onClick={stopSession}>
                    <Square className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          </div>
          {isActive && <Progress value={progress} className="mt-3 h-2" />}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={cn("w-full max-w-md mx-auto", config.bgColor, config.borderColor)}>
      <CardHeader className="text-center">
        <CardTitle className={cn("text-xl font-bold flex items-center justify-center gap-2", config.color)}>
          <Icon className="h-6 w-6" />
          {config.label}
        </CardTitle>
        <div className="flex items-center justify-center gap-4 mt-2">
          <Badge variant="outline" className="text-xs">
            Session {completedSessions + 1}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {completedSessions} completed today
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Timer Display */}
        <div className="text-center">
          <div className="text-6xl font-bold font-mono text-gray-800 mb-2">{formatTime(timeLeft)}</div>
          {isActive && <Progress value={progress} className="h-3" />}
        </div>

        {/* Session Type Selector */}
        {!isActive && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Session Type</label>
            <Select value={sessionType} onValueChange={(value: any) => setSessionType(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="work">Work ({settings.workDuration} min)</SelectItem>
                <SelectItem value="short-break">Short Break ({settings.shortBreakDuration} min)</SelectItem>
                <SelectItem value="long-break">Long Break ({settings.longBreakDuration} min)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Task Selector */}
        {!isActive && sessionType === "work" && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Focus Task (Optional)</label>
            <Select value={selectedTaskId} onValueChange={setSelectedTaskId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a task to focus on..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="defaultTaskId">No specific task</SelectItem>
                {tasks
                  .filter((task) => task.status !== "completed")
                  .slice(0, 10)
                  .map((task) => (
                    <SelectItem key={task.id} value={task.id}>
                      {task.title}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Controls */}
        <div className="flex gap-3">
          {!isActive ? (
            <>
              <Button onClick={handleStart} className="flex-1 bg-violet-500 hover:bg-violet-600 text-white">
                <Play className="h-4 w-4 mr-2" />
                Start Session
              </Button>
              <Button variant="outline" onClick={resetTimer}>
                <RotateCcw className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button onClick={handlePauseResume} variant="outline" className="flex-1 bg-transparent">
                {isPaused ? (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Resume
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4 mr-2" />
                    Pause
                  </>
                )}
              </Button>
              <Button onClick={stopSession} variant="outline" className="flex-1 bg-transparent">
                <Square className="h-4 w-4 mr-2" />
                Stop
              </Button>
            </>
          )}
        </div>

        {/* Session Info */}
        {isActive && (
          <div className="text-center text-sm text-gray-600">
            {isPaused ? "Session paused" : `${config.label} in progress...`}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
