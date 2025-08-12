"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { Task } from "@/lib/types"
import { useTasks } from "@/lib/hooks/use-tasks"
import { CalendarIcon, X } from "lucide-react"
import { format } from "date-fns"

interface TaskCreationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  parentId?: string
  projectId?: string
}

export function TaskCreationDialog({ open, onOpenChange, parentId, projectId }: TaskCreationDialogProps) {
  const { createTask, tags, createTag } = useTasks()
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [priority, setPriority] = useState<Task["priority"]>("medium")
  const [eisenhowerQuadrant, setEisenhowerQuadrant] = useState<Task["eisenhowerQuadrant"]>("not-urgent-not-important")
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [newTagName, setNewTagName] = useState("")
  const [dueDate, setDueDate] = useState<Date>()
  const [scheduledDate, setScheduledDate] = useState<Date>()
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    createTask({
      title: title.trim(),
      description: description.trim() || undefined,
      parentId,
      projectId,
      priority,
      eisenhowerQuadrant,
      tags: selectedTags,
      dueDate,
      scheduledDate,
      estimatedMinutes,
    })

    // Reset form
    setTitle("")
    setDescription("")
    setPriority("medium")
    setEisenhowerQuadrant("not-urgent-not-important")
    setSelectedTags([])
    setDueDate(undefined)
    setScheduledDate(undefined)
    setEstimatedMinutes(undefined)
    onOpenChange(false)
  }

  const handleAddTag = () => {
    if (newTagName.trim() && !tags.find((tag) => tag.name === newTagName.trim())) {
      const newTag = createTag(newTagName.trim(), "#8b5cf6")
      setSelectedTags([...selectedTags, newTag.name])
      setNewTagName("")
    }
  }

  const removeTag = (tagName: string) => {
    setSelectedTags(selectedTags.filter((tag) => tag !== tagName))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-gray-800">
            {parentId ? "Create Subtask" : "Create New Task"}
          </DialogTitle>
          <DialogDescription>Add a new task to organize your chaos and boost productivity.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-sm font-semibold text-gray-700">
              Task Title *
            </Label>
            <Input
              id="title"
              placeholder="What needs to be done?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm font-semibold text-gray-700">
              Description
            </Label>
            <Textarea
              id="description"
              placeholder="Add more details about this task..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          {/* Priority and Eisenhower Quadrant */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">Priority</Label>
              <Select value={priority} onValueChange={(value: Task["priority"]) => setPriority(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">Eisenhower Matrix</Label>
              <Select
                value={eisenhowerQuadrant}
                onValueChange={(value: Task["eisenhowerQuadrant"]) => setEisenhowerQuadrant(value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="urgent-important">Urgent + Important</SelectItem>
                  <SelectItem value="not-urgent-important">Important</SelectItem>
                  <SelectItem value="urgent-not-important">Urgent</SelectItem>
                  <SelectItem value="not-urgent-not-important">Neither</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold text-gray-700">Tags</Label>
            <div className="flex flex-wrap gap-2 mb-2">
              {selectedTags.map((tag) => (
                <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                  {tag}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => removeTag(tag)} />
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Add a tag..."
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTag())}
              />
              <Button type="button" variant="outline" onClick={handleAddTag}>
                Add
              </Button>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">Due Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("w-full justify-start text-left font-normal", !dueDate && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dueDate ? format(dueDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={dueDate} onSelect={setDueDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">Scheduled Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !scheduledDate && "text-muted-foreground",
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {scheduledDate ? format(scheduledDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={scheduledDate} onSelect={setScheduledDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Estimated Time */}
          <div className="space-y-2">
            <Label htmlFor="estimatedMinutes" className="text-sm font-semibold text-gray-700">
              Estimated Time (minutes)
            </Label>
            <Input
              id="estimatedMinutes"
              type="number"
              placeholder="How long will this take?"
              value={estimatedMinutes || ""}
              onChange={(e) => setEstimatedMinutes(e.target.value ? Number.parseInt(e.target.value) : undefined)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-violet-500 hover:bg-violet-600 text-white">
              Create Task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
