import type { User } from "../types"

interface SessionData {
  userId: string
  email: string
  createdAt: number
  lastActivity: number
  expiresAt: number
}

class SessionManager {
  private readonly sessionTimeout = 24 * 60 * 60 * 1000 // 24 hours
  private readonly inactivityTimeout = 2 * 60 * 60 * 1000 // 2 hours

  generateSessionToken(): string {
    const array = new Uint8Array(32)
    crypto.getRandomValues(array)
    return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("")
  }

  createSession(user: User): string {
    const sessionToken = this.generateSessionToken()
    const now = Date.now()

    const sessionData: SessionData = {
      userId: user.id,
      email: user.email,
      createdAt: now,
      lastActivity: now,
      expiresAt: now + this.sessionTimeout,
    }

    localStorage.setItem(`chaos-planner-session-${sessionToken}`, JSON.stringify(sessionData))
    localStorage.setItem("chaos-planner-current-session", sessionToken)

    return sessionToken
  }

  validateSession(sessionToken?: string): SessionData | null {
    const token = sessionToken || localStorage.getItem("chaos-planner-current-session")
    if (!token) return null

    const sessionDataStr = localStorage.getItem(`chaos-planner-session-${token}`)
    if (!sessionDataStr) return null

    try {
      const sessionData: SessionData = JSON.parse(sessionDataStr)
      const now = Date.now()

      // Check if session has expired
      if (now > sessionData.expiresAt) {
        this.destroySession(token)
        return null
      }

      // Check for inactivity timeout
      if (now - sessionData.lastActivity > this.inactivityTimeout) {
        this.destroySession(token)
        return null
      }

      // Update last activity
      sessionData.lastActivity = now
      localStorage.setItem(`chaos-planner-session-${token}`, JSON.stringify(sessionData))

      return sessionData
    } catch {
      this.destroySession(token)
      return null
    }
  }

  destroySession(sessionToken?: string): void {
    const token = sessionToken || localStorage.getItem("chaos-planner-current-session")
    if (!token) return

    localStorage.removeItem(`chaos-planner-session-${token}`)
    localStorage.removeItem("chaos-planner-current-session")
  }

  destroyAllSessions(userId: string): void {
    const keys = Object.keys(localStorage)
    keys.forEach((key) => {
      if (key.startsWith("chaos-planner-session-")) {
        try {
          const sessionData = JSON.parse(localStorage.getItem(key) || "{}")
          if (sessionData.userId === userId) {
            localStorage.removeItem(key)
          }
        } catch {
          localStorage.removeItem(key)
        }
      }
    })
    localStorage.removeItem("chaos-planner-current-session")
  }
}

export const sessionManager = new SessionManager()
