export interface User {
  id: string
  email: string
  name: string
  passwordHash: string // Added password hash for secure authentication
  avatar?: string
  createdAt: Date
  updatedAt: Date
}

export interface Project {
  id: string
  name: string
  description?: string
  color: string
  userId: string
  parentId?: string
  isArchived: boolean
  createdAt: Date
  updatedAt: Date
  members: ProjectMember[]
}

export interface ProjectMember {
  userId: string
  projectId: string
  role: "owner" | "admin" | "member" | "viewer"
  invitedAt: Date
  joinedAt?: Date
}

export interface Task {
  id: string
  title: string
  description?: string
  projectId?: string
  parentId?: string
  userId: string
  assigneeId?: string
  status: "todo" | "in-progress" | "completed" | "cancelled"
  priority: "low" | "medium" | "high" | "urgent"
  eisenhowerQuadrant: "urgent-important" | "not-urgent-important" | "urgent-not-important" | "not-urgent-not-important"
  tags: string[]
  dueDate?: Date
  scheduledDate?: Date
  estimatedMinutes?: number
  actualMinutes?: number
  pomodoroSessions: number
  isRecurring: boolean
  recurringPattern?: RecurringPattern
  createdAt: Date
  updatedAt: Date
  completedAt?: Date
  children: Task[]
}

export interface RecurringPattern {
  type: "daily" | "weekly" | "monthly" | "yearly"
  interval: number
  daysOfWeek?: number[]
  dayOfMonth?: number
  endDate?: Date
}

export interface Tag {
  id: string
  name: string
  color: string
  userId: string
  createdAt: Date
}

export interface PomodoroSession {
  id: string
  taskId: string
  userId: string
  startTime: Date
  endTime?: Date
  duration: number
  type: "work" | "short-break" | "long-break"
  completed: boolean
}

export interface CalendarEvent {
  id: string
  title: string
  description?: string
  startTime: Date
  endTime: Date
  taskId?: string
  projectId?: string
  userId: string
  isAllDay: boolean
  recurrence?: RecurringPattern
}

export interface BrainDumpItem {
  id: string
  content: string
  userId: string
  processed: boolean
  createdAt: Date
  processedAt?: Date
  convertedToTaskId?: string
}

export interface ViewPreferences {
  userId: string
  defaultView: "dashboard" | "today" | "projects" | "calendar" | "matrix" | "focus"
  sidebarCollapsed: boolean
  theme: "light" | "dark" | "system"
  pomodoroSettings: PomodoroSettings
  notifications: NotificationSettings
}

export interface PomodoroSettings {
  workDuration: number
  shortBreakDuration: number
  longBreakDuration: number
  sessionsUntilLongBreak: number
  autoStartBreaks: boolean
  autoStartPomodoros: boolean
  soundEnabled: boolean
}

export interface NotificationSettings {
  taskReminders: boolean
  pomodoroAlerts: boolean
  projectUpdates: boolean
  emailNotifications: boolean
}

export type ViewMode = "dashboard" | "today" | "projects" | "calendar" | "matrix" | "focus" | "reports"
