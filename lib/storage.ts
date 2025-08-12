import { supabase } from "./database/supabase"
import type { User, Project, Task, Tag, PomodoroSession, CalendarEvent, BrainDumpItem, ViewPreferences } from "./types"

class HybridStorageManager {
  private isOnline(): boolean {
    return navigator.onLine
  }

  private getKey(type: string, userId?: string): string {
    return userId ? `chaos-planner-${type}-${userId}` : `chaos-planner-${type}`
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      if (this.isOnline()) {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user) {
          const { data: profile } = await supabase.from("users").select("*").eq("id", user.id).single()

          if (profile) {
            const userData: User = {
              id: profile.id,
              email: profile.email,
              name: profile.name,
              avatarUrl: profile.avatar_url,
              createdAt: new Date(profile.created_at),
              updatedAt: new Date(profile.updated_at),
            }
            // Cache locally
            localStorage.setItem(this.getKey("current-user"), JSON.stringify(userData))
            return userData
          }
        }
      }

      // Fallback to localStorage
      const userData = localStorage.getItem(this.getKey("current-user"))
      return userData ? JSON.parse(userData) : null
    } catch (error) {
      console.error("Error getting current user:", error)
      // Fallback to localStorage
      const userData = localStorage.getItem(this.getKey("current-user"))
      return userData ? JSON.parse(userData) : null
    }
  }

  async setCurrentUser(user: User): Promise<void> {
    localStorage.setItem(this.getKey("current-user"), JSON.stringify(user))

    if (this.isOnline()) {
      try {
        await supabase.from("users").upsert({
          id: user.id,
          email: user.email,
          name: user.name,
          avatar_url: user.avatarUrl,
          updated_at: new Date().toISOString(),
        })
      } catch (error) {
        console.error("Error syncing user to Supabase:", error)
      }
    }
  }

  async getProjects(userId: string): Promise<Project[]> {
    try {
      if (this.isOnline()) {
        const { data, error } = await supabase
          .from("projects")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })

        if (!error && data) {
          const projects: Project[] = data.map((p) => ({
            id: p.id,
            name: p.name,
            description: p.description || "",
            color: p.color,
            userId: p.user_id,
            parentId: p.parent_id,
            isArchived: p.is_archived,
            members: [], // Will be populated from separate table if needed
            createdAt: new Date(p.created_at),
            updatedAt: new Date(p.updated_at),
          }))

          // Cache locally
          localStorage.setItem(this.getKey("projects", userId), JSON.stringify(projects))
          return projects
        }
      }

      // Fallback to localStorage
      const projects = localStorage.getItem(this.getKey("projects", userId))
      return projects ? JSON.parse(projects) : []
    } catch (error) {
      console.error("Error getting projects:", error)
      const projects = localStorage.getItem(this.getKey("projects", userId))
      return projects ? JSON.parse(projects) : []
    }
  }

  async saveProjects(userId: string, projects: Project[]): Promise<void> {
    localStorage.setItem(this.getKey("projects", userId), JSON.stringify(projects))

    if (this.isOnline()) {
      try {
        const supabaseProjects = projects.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          color: p.color,
          user_id: p.userId,
          parent_id: p.parentId,
          is_archived: p.isArchived,
          updated_at: new Date().toISOString(),
        }))

        await supabase.from("projects").upsert(supabaseProjects)
      } catch (error) {
        console.error("Error syncing projects to Supabase:", error)
      }
    }
  }

  async getTasks(userId: string): Promise<Task[]> {
    try {
      if (this.isOnline()) {
        const { data, error } = await supabase
          .from("tasks")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })

        if (!error && data) {
          const tasks: Task[] = data.map((t) => ({
            id: t.id,
            title: t.title,
            description: t.description || "",
            projectId: t.project_id,
            parentId: t.parent_id,
            userId: t.user_id,
            assigneeId: null, // Will be added if needed
            status: t.status as any,
            priority: t.priority as any,
            eisenhowerQuadrant: t.eisenhower_quadrant as any,
            tags: t.tags,
            dueDate: t.due_date ? new Date(t.due_date) : undefined,
            scheduledDate: t.scheduled_date ? new Date(t.scheduled_date) : undefined,
            estimatedMinutes: t.estimated_minutes,
            actualMinutes: t.actual_minutes,
            pomodoroSessions: t.pomodoro_sessions,
            isRecurring: t.is_recurring,
            createdAt: new Date(t.created_at),
            updatedAt: new Date(t.updated_at),
            completedAt: t.completed_at ? new Date(t.completed_at) : undefined,
          }))

          // Cache locally
          localStorage.setItem(this.getKey("tasks", userId), JSON.stringify(tasks))
          return tasks
        }
      }

      // Fallback to localStorage
      const tasks = localStorage.getItem(this.getKey("tasks", userId))
      return tasks ? JSON.parse(tasks) : []
    } catch (error) {
      console.error("Error getting tasks:", error)
      const tasks = localStorage.getItem(this.getKey("tasks", userId))
      return tasks ? JSON.parse(tasks) : []
    }
  }

  async saveTasks(userId: string, tasks: Task[]): Promise<void> {
    localStorage.setItem(this.getKey("tasks", userId), JSON.stringify(tasks))

    if (this.isOnline()) {
      try {
        const supabaseTasks = tasks.map((t) => ({
          id: t.id,
          title: t.title,
          description: t.description,
          project_id: t.projectId,
          parent_id: t.parentId,
          user_id: t.userId,
          status: t.status,
          priority: t.priority,
          eisenhower_quadrant: t.eisenhowerQuadrant,
          tags: t.tags,
          due_date: t.dueDate?.toISOString(),
          scheduled_date: t.scheduledDate?.toISOString(),
          estimated_minutes: t.estimatedMinutes,
          actual_minutes: t.actualMinutes,
          pomodoro_sessions: t.pomodoroSessions,
          is_recurring: t.isRecurring,
          updated_at: new Date().toISOString(),
          completed_at: t.completedAt?.toISOString(),
        }))

        await supabase.from("tasks").upsert(supabaseTasks)
      } catch (error) {
        console.error("Error syncing tasks to Supabase:", error)
      }
    }
  }

  getTags(userId: string): Tag[] {
    const tags = localStorage.getItem(this.getKey("tags", userId))
    return tags ? JSON.parse(tags) : []
  }

  saveTags(userId: string, tags: Tag[]): void {
    localStorage.setItem(this.getKey("tags", userId), JSON.stringify(tags))
  }

  getPomodoroSessions(userId: string): PomodoroSession[] {
    const sessions = localStorage.getItem(this.getKey("pomodoro-sessions", userId))
    return sessions ? JSON.parse(sessions) : []
  }

  savePomodoroSessions(userId: string, sessions: PomodoroSession[]): void {
    localStorage.setItem(this.getKey("pomodoro-sessions", userId), JSON.stringify(sessions))
  }

  getCalendarEvents(userId: string): CalendarEvent[] {
    const events = localStorage.getItem(this.getKey("calendar-events", userId))
    return events ? JSON.parse(events) : []
  }

  saveCalendarEvents(userId: string, events: CalendarEvent[]): void {
    localStorage.setItem(this.getKey("calendar-events", userId), JSON.stringify(events))
  }

  getBrainDumpItems(userId: string): BrainDumpItem[] {
    const items = localStorage.getItem(this.getKey("brain-dump", userId))
    return items ? JSON.parse(items) : []
  }

  saveBrainDumpItems(userId: string, items: BrainDumpItem[]): void {
    localStorage.setItem(this.getKey("brain-dump", userId), JSON.stringify(items))
  }

  getViewPreferences(userId: string): ViewPreferences | null {
    const prefs = localStorage.getItem(this.getKey("view-preferences", userId))
    return prefs ? JSON.parse(prefs) : null
  }

  saveViewPreferences(userId: string, preferences: ViewPreferences): void {
    localStorage.setItem(this.getKey("view-preferences", userId), JSON.stringify(preferences))
  }

  clearUserData(userId: string): void {
    const keys = ["projects", "tasks", "tags", "pomodoro-sessions", "calendar-events", "brain-dump", "view-preferences"]
    keys.forEach((key) => {
      localStorage.removeItem(this.getKey(key, userId))
    })
  }

  exportUserData(userId: string): string {
    const data = {
      projects: this.getProjects(userId),
      tasks: this.getTasks(userId),
      tags: this.getTags(userId),
      pomodoroSessions: this.getPomodoroSessions(userId),
      calendarEvents: this.getCalendarEvents(userId),
      brainDumpItems: this.getBrainDumpItems(userId),
      viewPreferences: this.getViewPreferences(userId),
      exportedAt: new Date().toISOString(),
    }
    return JSON.stringify(data, null, 2)
  }
}

export const storageManager = new HybridStorageManager()
