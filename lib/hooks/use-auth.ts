"use client"

import type React from "react"
import { useState, useEffect, createContext, useContext } from "react"
import type { User } from "../types"
import { storageManager } from "../storage"
import { loginRateLimiter, registrationRateLimiter } from "../security/rate-limiter"
import { sessionManager } from "../security/session-manager"
import { inputSanitizer } from "../security/input-sanitizer"
import { securityErrorHandler } from "../security/error-handler"

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (email: string, password: string, name: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const hashPassword = async (password: string): Promise<string> => {
  const encoder = new TextEncoder()
  const data = encoder.encode(password + process.env.NEXT_PUBLIC_SALT || "chaos-planner-salt")
  const hash = await crypto.subtle.digest("SHA-256", data)
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

const validatePassword = (password: string): { valid: boolean; errors: string[] } => {
  const errors: string[] = []

  if (password.length < 8) {
    errors.push("Password must be at least 8 characters long")
  }
  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter")
  }
  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter")
  }
  if (!/\d/.test(password)) {
    errors.push("Password must contain at least one number")
  }
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push("Password must contain at least one special character")
  }

  return { valid: errors.length === 0, errors }
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Enhanced session validation on app load
    const sessionData = sessionManager.validateSession()
    if (sessionData) {
      const users = storageManager.getUsers()
      const currentUser = users.find((u) => u.id === sessionData.userId)
      if (currentUser) {
        setUser(currentUser)
      } else {
        sessionManager.destroySession()
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // Added input sanitization and rate limiting
      const sanitizedEmail = inputSanitizer.sanitizeEmail(email)
      if (!sanitizedEmail) {
        return securityErrorHandler.handleValidationError("email", email)
      }

      const identifier = `login_${sanitizedEmail}`
      if (loginRateLimiter.isRateLimited(identifier)) {
        const remainingTime = loginRateLimiter.getRemainingTime(identifier)
        return securityErrorHandler.handleRateLimitError(remainingTime)
      }

      loginRateLimiter.recordAttempt(identifier)

      const users = storageManager.getUsers()
      const user = users.find((u) => u.email === sanitizedEmail)

      if (!user) {
        return securityErrorHandler.handleAuthenticationError(new Error("User not found"))
      }

      const hashedPassword = await hashPassword(password)
      if (user.passwordHash !== hashedPassword) {
        return securityErrorHandler.handleAuthenticationError(new Error("Invalid password"))
      }

      // Create secure session instead of just storing user
      sessionManager.createSession(user)
      loginRateLimiter.reset(identifier) // Reset on successful login
      storageManager.setCurrentUser(user)
      setUser(user)
      return { success: true }
    } catch (error) {
      return securityErrorHandler.handleAuthenticationError(error)
    }
  }

  const register = async (
    email: string,
    password: string,
    name: string,
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      // Added input sanitization and rate limiting for registration
      const sanitizedEmail = inputSanitizer.sanitizeEmail(email)
      const sanitizedName = inputSanitizer.sanitizeString(name)

      if (!sanitizedEmail) {
        return securityErrorHandler.handleValidationError("email", email)
      }

      if (!sanitizedName || sanitizedName.length < 2) {
        return securityErrorHandler.handleValidationError("name", name)
      }

      const identifier = `register_${sanitizedEmail}`
      if (registrationRateLimiter.isRateLimited(identifier)) {
        const remainingTime = registrationRateLimiter.getRemainingTime(identifier)
        return securityErrorHandler.handleRateLimitError(remainingTime)
      }

      registrationRateLimiter.recordAttempt(identifier)

      const passwordValidation = validatePassword(password)
      if (!passwordValidation.valid) {
        return { success: false, error: passwordValidation.errors.join(". ") }
      }

      const users = storageManager.getUsers()
      if (users.some((u) => u.email === sanitizedEmail)) {
        return { success: false, error: "An account with this email already exists" }
      }

      const hashedPassword = await hashPassword(password)
      const newUser: User = {
        id: crypto.randomUUID(),
        email: sanitizedEmail,
        name: sanitizedName,
        passwordHash: hashedPassword,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      storageManager.addUser(newUser)
      sessionManager.createSession(newUser)
      storageManager.setCurrentUser(newUser)
      setUser(newUser)

      return { success: true }
    } catch (error) {
      return securityErrorHandler.handleAuthenticationError(error)
    }
  }

  const logout = () => {
    // Enhanced logout with session cleanup
    if (user) {
      sessionManager.destroySession()
    }
    localStorage.removeItem("chaos-planner-current-user")
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, login, register, logout, isLoading }}>{children}</AuthContext.Provider>
}
