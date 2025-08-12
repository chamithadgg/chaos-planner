class InputSanitizer {
  sanitizeString(input: string): string {
    return input
      .trim()
      .replace(/[<>]/g, "") // Remove potential HTML tags
      .replace(/javascript:/gi, "") // Remove javascript: protocol
      .replace(/on\w+=/gi, "") // Remove event handlers
      .substring(0, 1000) // Limit length
  }

  sanitizeEmail(email: string): string {
    const sanitized = this.sanitizeString(email).toLowerCase()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(sanitized) ? sanitized : ""
  }

  sanitizeTaskTitle(title: string): string {
    return this.sanitizeString(title).substring(0, 200)
  }

  sanitizeDescription(description: string): string {
    return this.sanitizeString(description).substring(0, 2000)
  }

  sanitizeProjectName(name: string): string {
    return this.sanitizeString(name).substring(0, 100)
  }

  validateAndSanitizeColor(color: string): string {
    const validColors = [
      "red",
      "orange",
      "yellow",
      "green",
      "blue",
      "indigo",
      "purple",
      "pink",
      "gray",
      "slate",
      "zinc",
      "neutral",
      "stone",
      "amber",
      "lime",
      "emerald",
      "teal",
      "cyan",
      "sky",
      "violet",
      "fuchsia",
      "rose",
    ]

    const sanitized = this.sanitizeString(color).toLowerCase()
    return validColors.includes(sanitized) ? sanitized : "blue"
  }
}

export const inputSanitizer = new InputSanitizer()
