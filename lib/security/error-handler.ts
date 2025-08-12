interface SecurityError {
  code: string
  message: string
  userMessage: string
}

class SecurityErrorHandler {
  private logError(error: SecurityError, context?: any): void {
    // In production, this would send to a logging service
    console.error("Security Error:", {
      code: error.code,
      message: error.message,
      context,
      timestamp: new Date().toISOString(),
    })
  }

  handleAuthenticationError(error: any): { success: false; error: string } {
    const securityError: SecurityError = {
      code: "AUTH_ERROR",
      message: error?.message || "Authentication failed",
      userMessage: "Invalid email or password",
    }

    this.logError(securityError)
    return { success: false, error: securityError.userMessage }
  }

  handleRateLimitError(remainingTime: number): { success: false; error: string } {
    const securityError: SecurityError = {
      code: "RATE_LIMIT",
      message: `Rate limit exceeded, ${remainingTime}s remaining`,
      userMessage: `Too many attempts. Please try again in ${Math.ceil(remainingTime / 60)} minutes.`,
    }

    this.logError(securityError)
    return { success: false, error: securityError.userMessage }
  }

  handleValidationError(field: string, value: any): { success: false; error: string } {
    const securityError: SecurityError = {
      code: "VALIDATION_ERROR",
      message: `Invalid ${field}: ${JSON.stringify(value)}`,
      userMessage: `Please check your ${field} and try again.`,
    }

    this.logError(securityError, { field, value })
    return { success: false, error: securityError.userMessage }
  }

  handleSessionError(): { success: false; error: string } {
    const securityError: SecurityError = {
      code: "SESSION_ERROR",
      message: "Session validation failed",
      userMessage: "Your session has expired. Please log in again.",
    }

    this.logError(securityError)
    return { success: false, error: securityError.userMessage }
  }
}

export const securityErrorHandler = new SecurityErrorHandler()
