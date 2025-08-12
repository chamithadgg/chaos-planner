"use client"

import { useState, useEffect, useRef } from "react"
import type { PomodoroSession, PomodoroSettings } from "../types"
import { storageManager } from "../storage"
import { useAuth } from "./use-auth"

export function usePomodoro() {
  const { user } = useAuth()
  const [sessions, setSessions] = useState<PomodoroSession[]>([])
  const [isActive, setIsActive] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [timeLeft, setTimeLeft] = useState(25 * 60) // 25 minutes in seconds
  const [currentSession, setCurrentSession] = useState<PomodoroSession | null>(null)
  const [sessionType, setSessionType] = useState<"work" | "short-break" | "long-break">("work")
  const [completedSessions, setCompletedSessions] = useState(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const defaultSettings: PomodoroSettings = {
    workDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    sessionsUntilLongBreak: 4,
    autoStartBreaks: false,
    autoStartPomodoros: false,
    soundEnabled: true,
  }

  const [settings, setSettings] = useState<PomodoroSettings>(defaultSettings)

  useEffect(() => {
    if (user) {
      setSessions(storageManager.getPomodoroSessions(user.id))
      const prefs = storageManager.getViewPreferences(user.id)
      if (prefs?.pomodoroSettings) {
        setSettings(prefs.pomodoroSettings)
      }
    }
  }, [user])

  useEffect(() => {
    if (isActive && !isPaused && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleSessionComplete()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isActive, isPaused, timeLeft])

  const saveSessions = (newSessions: PomodoroSession[]) => {
    if (user) {
      setSessions(newSessions)
      storageManager.savePomodoroSessions(user.id, newSessions)
    }
  }

  const startSession = (taskId?: string) => {
    if (!user) return

    const duration = getDurationForSessionType(sessionType)
    const newSession: PomodoroSession = {
      id: crypto.randomUUID(),
      taskId: taskId || "",
      userId: user.id,
      startTime: new Date(),
      duration: duration * 60,
      type: sessionType,
      completed: false,
    }

    setCurrentSession(newSession)
    setTimeLeft(duration * 60)
    setIsActive(true)
    setIsPaused(false)
  }

  const pauseSession = () => {
    setIsPaused(true)
  }

  const resumeSession = () => {
    setIsPaused(false)
  }

  const stopSession = () => {
    if (currentSession) {
      const updatedSession = {
        ...currentSession,
        endTime: new Date(),
        completed: false,
      }
      const updatedSessions = [...sessions, updatedSession]
      saveSessions(updatedSessions)
    }

    setIsActive(false)
    setIsPaused(false)
    setCurrentSession(null)
    resetTimer()
  }

  const handleSessionComplete = () => {
    if (currentSession) {
      const updatedSession = {
        ...currentSession,
        endTime: new Date(),
        completed: true,
      }
      const updatedSessions = [...sessions, updatedSession]
      saveSessions(updatedSessions)

      if (sessionType === "work") {
        setCompletedSessions((prev) => prev + 1)
      }

      // Play sound if enabled
      if (settings.soundEnabled) {
        playNotificationSound()
      }

      // Auto-start next session if enabled
      const nextSessionType = getNextSessionType()
      setSessionType(nextSessionType)

      if (
        (nextSessionType !== "work" && settings.autoStartBreaks) ||
        (nextSessionType === "work" && settings.autoStartPomodoros)
      ) {
        setTimeout(() => {
          startSession(currentSession.taskId)
        }, 1000)
      } else {
        setIsActive(false)
        setCurrentSession(null)
        resetTimer()
      }
    }
  }

  const resetTimer = () => {
    const duration = getDurationForSessionType(sessionType)
    setTimeLeft(duration * 60)
  }

  const getDurationForSessionType = (type: "work" | "short-break" | "long-break"): number => {
    switch (type) {
      case "work":
        return settings.workDuration
      case "short-break":
        return settings.shortBreakDuration
      case "long-break":
        return settings.longBreakDuration
      default:
        return settings.workDuration
    }
  }

  const getNextSessionType = (): "work" | "short-break" | "long-break" => {
    if (sessionType === "work") {
      return completedSessions % settings.sessionsUntilLongBreak === settings.sessionsUntilLongBreak - 1
        ? "long-break"
        : "short-break"
    }
    return "work"
  }

  const playNotificationSound = () => {
    // Create a simple beep sound
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)

    oscillator.frequency.value = 800
    oscillator.type = "sine"
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)

    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + 0.5)
  }

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes.toString().padStart(2, "0")}:${remainingSeconds.toString().padStart(2, "0")}`
  }

  const getTodaySessions = () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    return sessions.filter((session) => {
      const sessionDate = new Date(session.startTime)
      return sessionDate >= today && sessionDate < tomorrow && session.completed
    })
  }

  const getTotalFocusTime = () => {
    const todaySessions = getTodaySessions()
    return todaySessions.reduce((total, session) => total + session.duration, 0)
  }

  return {
    sessions,
    isActive,
    isPaused,
    timeLeft,
    currentSession,
    sessionType,
    completedSessions,
    settings,
    startSession,
    pauseSession,
    resumeSession,
    stopSession,
    resetTimer,
    setSessionType,
    setSettings,
    formatTime,
    getTodaySessions,
    getTotalFocusTime,
  }
}
