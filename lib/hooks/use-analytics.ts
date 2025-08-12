"use client"

import { useMemo } from "react"
import { useTasks } from "./use-tasks"
import { useProjects } from "./use-projects"
import { usePomodoro } from "./use-pomodoro"

export function useAnalytics() {
  const { tasks } = useTasks()
  const { projects } = useProjects()
  const { sessions } = usePomodoro()

  const analytics = useMemo(() => {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    // Task Analytics
    const totalTasks = tasks.length
    const completedTasks = tasks.filter((task) => task.status === "completed").length
    const overdueTasks = tasks.filter((task) => {
      if (!task.dueDate || task.status === "completed") return false
      return new Date(task.dueDate) < today
    }).length

    const todayTasks = tasks.filter((task) => {
      if (!task.scheduledDate && !task.dueDate) return false
      const taskDate = new Date(task.scheduledDate || task.dueDate!)
      return taskDate >= today && taskDate < new Date(today.getTime() + 24 * 60 * 60 * 1000)
    })

    const completedToday = todayTasks.filter((task) => task.status === "completed").length
    const todayCompletionRate = todayTasks.length > 0 ? (completedToday / todayTasks.length) * 100 : 0

    // Weekly task completion trend
    const weeklyData = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(today.getTime() - (6 - i) * 24 * 60 * 60 * 1000)
      const dayTasks = tasks.filter((task) => {
        if (!task.completedAt) return false
        const completedDate = new Date(task.completedAt)
        return completedDate >= date && completedDate < new Date(date.getTime() + 24 * 60 * 60 * 1000)
      })
      return {
        date: date.toLocaleDateString("en-US", { weekday: "short" }),
        completed: dayTasks.length,
      }
    })

    // Priority distribution
    const priorityDistribution = {
      urgent: tasks.filter((task) => task.priority === "urgent" && task.status !== "completed").length,
      high: tasks.filter((task) => task.priority === "high" && task.status !== "completed").length,
      medium: tasks.filter((task) => task.priority === "medium" && task.status !== "completed").length,
      low: tasks.filter((task) => task.priority === "low" && task.status !== "completed").length,
    }

    // Eisenhower Matrix distribution
    const matrixDistribution = {
      "urgent-important": tasks.filter(
        (task) => task.eisenhowerQuadrant === "urgent-important" && task.status !== "completed",
      ).length,
      "not-urgent-important": tasks.filter(
        (task) => task.eisenhowerQuadrant === "not-urgent-important" && task.status !== "completed",
      ).length,
      "urgent-not-important": tasks.filter(
        (task) => task.eisenhowerQuadrant === "urgent-not-important" && task.status !== "completed",
      ).length,
      "not-urgent-not-important": tasks.filter(
        (task) => task.eisenhowerQuadrant === "not-urgent-not-important" && task.status !== "completed",
      ).length,
    }

    // Project Analytics
    const activeProjects = projects.filter((project) => !project.isArchived).length
    const projectsWithTasks = projects.filter((project) => {
      return tasks.some((task) => task.projectId === project.id)
    }).length

    const projectProgress = projects
      .filter((project) => !project.isArchived)
      .map((project) => {
        const projectTasks = tasks.filter((task) => task.projectId === project.id)
        const completedProjectTasks = projectTasks.filter((task) => task.status === "completed")
        const progress = projectTasks.length > 0 ? (completedProjectTasks.length / projectTasks.length) * 100 : 0
        return {
          name: project.name,
          progress,
          totalTasks: projectTasks.length,
          completedTasks: completedProjectTasks.length,
          color: project.color,
        }
      })
      .sort((a, b) => b.progress - a.progress)

    // Time Analytics
    const todaySessions = sessions.filter((session) => {
      const sessionDate = new Date(session.startTime)
      return sessionDate >= today && sessionDate < new Date(today.getTime() + 24 * 60 * 60 * 1000)
    })

    const totalFocusTime = todaySessions.reduce((total, session) => {
      return session.completed ? total + session.duration : total
    }, 0)

    const weeklyFocusData = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(today.getTime() - (6 - i) * 24 * 60 * 60 * 1000)
      const daySessions = sessions.filter((session) => {
        const sessionDate = new Date(session.startTime)
        return sessionDate >= date && sessionDate < new Date(date.getTime() + 24 * 60 * 60 * 1000) && session.completed
      })
      const focusMinutes = daySessions.reduce((total, session) => total + session.duration / 60, 0)
      return {
        date: date.toLocaleDateString("en-US", { weekday: "short" }),
        minutes: Math.round(focusMinutes),
      }
    })

    // Productivity Score (0-100)
    const completionScore = totalTasks > 0 ? (completedTasks / totalTasks) * 40 : 0
    const todayScore = todayCompletionRate * 0.3
    const focusScore = Math.min((totalFocusTime / (4 * 60 * 60)) * 20, 20) // Max 4 hours = 20 points
    const overdueScore = Math.max(10 - overdueTasks, 0) // Lose points for overdue tasks
    const productivityScore = Math.round(completionScore + todayScore + focusScore + overdueScore)

    return {
      tasks: {
        total: totalTasks,
        completed: completedTasks,
        overdue: overdueTasks,
        today: todayTasks.length,
        completedToday,
        todayCompletionRate,
        weeklyData,
        priorityDistribution,
        matrixDistribution,
      },
      projects: {
        active: activeProjects,
        withTasks: projectsWithTasks,
        progress: projectProgress,
      },
      time: {
        todayFocusTime: totalFocusTime,
        todaySessions: todaySessions.length,
        weeklyFocusData,
      },
      productivity: {
        score: productivityScore,
        completionScore,
        todayScore,
        focusScore,
        overdueScore,
      },
    }
  }, [tasks, projects, sessions])

  return analytics
}
