"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import type { Task } from "@/lib/types"
import { useTasks } from "@/lib/hooks/use-tasks"
import {
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Plus,
  Calendar,
  Clock,
  Tag,
  AlertCircle,
  CheckCircle2,
} from "lucide-react"

interface TaskItemProps {
  task: Task
  level?: number
  showProject?: boolean
}

const priorityColors = {
  low: "bg-gray-100 text-gray-700",
  medium: "bg-blue-100 text-blue-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
}

const priorityIcons = {
  low: null,
  medium: Clock,
  high: AlertCircle,
  urgent: AlertCircle,
}

export function TaskItem({ task, level = 0, showProject = false }: TaskItemProps) {
  const { getSubtasks, toggleTaskComplete, updateTask, createTask, deleteTask } = useTasks()
  const [isExpanded, setIsExpanded] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(task.title)
  const [showAddSubtask, setShowAddSubtask] = useState(false)
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("")

  const subtasks = getSubtasks(task.id)
  const hasSubtasks = subtasks.length > 0
  const PriorityIcon = priorityIcons[task.priority]

  const handleSaveEdit = () => {
    if (editTitle.trim()) {
      updateTask(task.id, { title: editTitle.trim() })
      setIsEditing(false)
    }
  }

  const handleAddSubtask = () => {
    if (newSubtaskTitle.trim()) {
      createTask({
        title: newSubtaskTitle.trim(),
        parentId: task.id,
        projectId: task.projectId,
        priority: task.priority,
        eisenhowerQuadrant: task.eisenhowerQuadrant,
      })
      setNewSubtaskTitle("")
      setShowAddSubtask(false)
      setIsExpanded(true)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === "Enter") {
      action()
    } else if (e.key === "Escape") {
      setIsEditing(false)
      setShowAddSubtask(false)
      setEditTitle(task.title)
      setNewSubtaskTitle("")
    }
  }

  return (
    <div className={cn("border-l-2 border-transparent", level > 0 && "ml-6 border-gray-200")}>
      <div
        className={cn(
          "flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 group",
          task.status === "completed" && "opacity-60",
        )}
      >
        {/* Expand/Collapse Button */}
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0 hover:bg-gray-200"
          onClick={() => setIsExpanded(!isExpanded)}
          disabled={!hasSubtasks && !showAddSubtask}
        >
          {hasSubtasks || showAddSubtask ? (
            isExpanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )
          ) : null}
        </Button>

        {/* Checkbox */}
        <Checkbox
          checked={task.status === "completed"}
          onCheckedChange={() => toggleTaskComplete(task.id)}
          className="data-[state=checked]:bg-violet-500 data-[state=checked]:border-violet-500"
        />

        {/* Task Content */}
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onBlur={handleSaveEdit}
              onKeyDown={(e) => handleKeyPress(e, handleSaveEdit)}
              className="h-8 text-sm"
              autoFocus
            />
          ) : (
            <div className="space-y-1">
              <div
                className={cn(
                  "text-sm font-medium cursor-pointer",
                  task.status === "completed" && "line-through text-gray-500",
                )}
                onClick={() => setIsEditing(true)}
              >
                {task.title}
              </div>
              {task.description && <div className="text-xs text-gray-500 line-clamp-2">{task.description}</div>}
            </div>
          )}
        </div>

        {/* Task Metadata */}
        <div className="flex items-center gap-2">
          {/* Priority */}
          <Badge className={cn("text-xs", priorityColors[task.priority])}>
            {PriorityIcon && <PriorityIcon className="h-3 w-3 mr-1" />}
            {task.priority}
          </Badge>

          {/* Tags */}
          {task.tags.map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs">
              <Tag className="h-3 w-3 mr-1" />
              {tag}
            </Badge>
          ))}

          {/* Due Date */}
          {task.dueDate && (
            <Badge variant="outline" className="text-xs">
              <Calendar className="h-3 w-3 mr-1" />
              {new Date(task.dueDate).toLocaleDateString()}
            </Badge>
          )}

          {/* Completion Status */}
          {task.status === "completed" && <CheckCircle2 className="h-4 w-4 text-green-500" />}

          {/* Actions Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100">
                <MoreHorizontal className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setShowAddSubtask(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Subtask
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setIsEditing(true)}>Edit</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => deleteTask(task.id)} className="text-red-600">
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Add Subtask Input */}
      {showAddSubtask && (
        <div className="ml-12 mb-2">
          <Input
            placeholder="Add a subtask..."
            value={newSubtaskTitle}
            onChange={(e) => setNewSubtaskTitle(e.target.value)}
            onKeyDown={(e) => handleKeyPress(e, handleAddSubtask)}
            onBlur={() => {
              if (!newSubtaskTitle.trim()) setShowAddSubtask(false)
            }}
            className="h-8 text-sm"
            autoFocus
          />
        </div>
      )}

      {/* Subtasks */}
      {isExpanded && hasSubtasks && (
        <div className="space-y-1">
          {subtasks.map((subtask) => (
            <TaskItem key={subtask.id} task={subtask} level={level + 1} showProject={showProject} />
          ))}
        </div>
      )}
    </div>
  )
}
