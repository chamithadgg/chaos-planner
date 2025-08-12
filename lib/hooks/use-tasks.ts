"use client"

import { useState, useEffect } from "react"
import type { Task, Tag, BrainDumpItem } from "../types"
import { storageManager } from "../storage"
import { useAuth } from "./use-auth"

export function useTasks() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [brainDumpItems, setBrainDumpItems] = useState<BrainDumpItem[]>([])

  useEffect(() => {
    if (user) {
      setTasks(storageManager.getTasks(user.id))
      setTags(storageManager.getTags(user.id))
      setBrainDumpItems(storageManager.getBrainDumpItems(user.id))
    }
  }, [user])

  const saveTasks = (newTasks: Task[]) => {
    if (user) {
      setTasks(newTasks)
      storageManager.saveTasks(user.id, newTasks)
    }
  }

  const saveTags = (newTags: Tag[]) => {
    if (user) {
      setTags(newTags)
      storageManager.saveTags(user.id, newTags)
    }
  }

  const saveBrainDump = (newItems: BrainDumpItem[]) => {
    if (user) {
      setBrainDumpItems(newItems)
      storageManager.saveBrainDumpItems(user.id, newItems)
    }
  }

  const createTask = (taskData: Partial<Task>): Task => {
    if (!user) throw new Error("User not authenticated")

    const newTask: Task = {
      id: crypto.randomUUID(),
      title: taskData.title || "",
      description: taskData.description,
      projectId: taskData.projectId,
      parentId: taskData.parentId,
      userId: user.id,
      assigneeId: taskData.assigneeId,
      status: taskData.status || "todo",
      priority: taskData.priority || "medium",
      eisenhowerQuadrant: taskData.eisenhowerQuadrant || "not-urgent-not-important",
      tags: taskData.tags || [],
      dueDate: taskData.dueDate,
      scheduledDate: taskData.scheduledDate,
      estimatedMinutes: taskData.estimatedMinutes,
      actualMinutes: taskData.actualMinutes,
      pomodoroSessions: taskData.pomodoroSessions || 0,
      isRecurring: taskData.isRecurring || false,
      recurringPattern: taskData.recurringPattern,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: taskData.completedAt,
      children: [],
    }

    const updatedTasks = [...tasks, newTask]
    saveTasks(updatedTasks)
    return newTask
  }

  const updateTask = (taskId: string, updates: Partial<Task>) => {
    const updatedTasks = tasks.map((task) =>
      task.id === taskId ? { ...task, ...updates, updatedAt: new Date() } : task,
    )
    saveTasks(updatedTasks)
  }

  const deleteTask = (taskId: string) => {
    const updatedTasks = tasks.filter((task) => task.id !== taskId && task.parentId !== taskId)
    saveTasks(updatedTasks)
  }

  const toggleTaskComplete = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId)
    if (task) {
      const newStatus = task.status === "completed" ? "todo" : "completed"
      const completedAt = newStatus === "completed" ? new Date() : undefined
      updateTask(taskId, { status: newStatus, completedAt })
    }
  }

  const createTag = (name: string, color: string): Tag => {
    if (!user) throw new Error("User not authenticated")

    const newTag: Tag = {
      id: crypto.randomUUID(),
      name,
      color,
      userId: user.id,
      createdAt: new Date(),
    }

    const updatedTags = [...tags, newTag]
    saveTags(updatedTags)
    return newTag
  }

  const addBrainDumpItem = (content: string): BrainDumpItem => {
    if (!user) throw new Error("User not authenticated")

    const newItem: BrainDumpItem = {
      id: crypto.randomUUID(),
      content,
      userId: user.id,
      processed: false,
      createdAt: new Date(),
    }

    const updatedItems = [...brainDumpItems, newItem]
    saveBrainDump(updatedItems)
    return newItem
  }

  const processBrainDumpItem = (itemId: string, convertToTask?: boolean) => {
    const item = brainDumpItems.find((i) => i.id === itemId)
    if (item && convertToTask) {
      const task = createTask({ title: item.content })
      const updatedItems = brainDumpItems.map((i) =>
        i.id === itemId ? { ...i, processed: true, processedAt: new Date(), convertedToTaskId: task.id } : i,
      )
      saveBrainDump(updatedItems)
    } else {
      const updatedItems = brainDumpItems.map((i) =>
        i.id === itemId ? { ...i, processed: true, processedAt: new Date() } : i,
      )
      saveBrainDump(updatedItems)
    }
  }

  // Helper functions
  const getTasksByProject = (projectId?: string) => {
    return tasks.filter((task) => task.projectId === projectId && !task.parentId)
  }

  const getSubtasks = (parentId: string) => {
    return tasks.filter((task) => task.parentId === parentId)
  }

  const getTodayTasks = () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    return tasks.filter((task) => {
      if (task.status === "completed") return false
      if (task.scheduledDate) {
        const scheduledDate = new Date(task.scheduledDate)
        return scheduledDate >= today && scheduledDate < tomorrow
      }
      if (task.dueDate) {
        const dueDate = new Date(task.dueDate)
        return dueDate >= today && dueDate < tomorrow
      }
      return false
    })
  }

  const getTasksByEisenhowerQuadrant = (quadrant: Task["eisenhowerQuadrant"]) => {
    return tasks.filter((task) => task.eisenhowerQuadrant === quadrant && task.status !== "completed")
  }

  return {
    tasks,
    tags,
    brainDumpItems,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    createTag,
    addBrainDumpItem,
    processBrainDumpItem,
    getTasksByProject,
    getSubtasks,
    getTodayTasks,
    getTasksByEisenhowerQuadrant,
  }
}
