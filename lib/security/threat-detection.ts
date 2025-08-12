export interface SecurityEvent {
  id: string
  userId: string
  type: "login_attempt" | "failed_login" | "suspicious_activity" | "data_access" | "permission_change"
  severity: "low" | "medium" | "high" | "critical"
  details: Record<string, any>
  ipAddress: string
  userAgent: string
  timestamp: Date
  resolved: boolean
}

export interface ThreatRule {
  id: string
  name: string
  description: string
  type: "rate_limit" | "geo_location" | "device_fingerprint" | "behavior_analysis"
  enabled: boolean
  config: Record<string, any>
}

export class ThreatDetectionEngine {
  private rules: Map<string, ThreatRule> = new Map()
  private events: SecurityEvent[] = []

  constructor() {
    this.initializeRules()
  }

  private initializeRules() {
    // Brute force detection
    this.rules.set("brute_force", {
      id: "brute_force",
      name: "Brute Force Detection",
      description: "Detect multiple failed login attempts",
      type: "rate_limit",
      enabled: true,
      config: {
        maxAttempts: 5,
        timeWindow: 15 * 60 * 1000, // 15 minutes
        blockDuration: 60 * 60 * 1000, // 1 hour
      },
    })

    // Suspicious location
    this.rules.set("geo_anomaly", {
      id: "geo_anomaly",
      name: "Geographic Anomaly",
      description: "Detect logins from unusual locations",
      type: "geo_location",
      enabled: true,
      config: {
        maxDistance: 1000, // km
        timeThreshold: 2 * 60 * 60 * 1000, // 2 hours
      },
    })

    // Device fingerprinting
    this.rules.set("device_anomaly", {
      id: "device_anomaly",
      name: "Device Anomaly",
      description: "Detect logins from new or suspicious devices",
      type: "device_fingerprint",
      enabled: true,
      config: {
        trustNewDevices: false,
        requireMFAForNewDevices: true,
      },
    })

    // Behavior analysis
    this.rules.set("behavior_anomaly", {
      id: "behavior_anomaly",
      name: "Behavior Anomaly",
      description: "Detect unusual user behavior patterns",
      type: "behavior_analysis",
      enabled: true,
      config: {
        sensitivityLevel: "medium",
        learningPeriod: 7 * 24 * 60 * 60 * 1000, // 7 days
      },
    })
  }

  async analyzeSecurityEvent(event: Partial<SecurityEvent>): Promise<SecurityEvent> {
    const securityEvent: SecurityEvent = {
      id: this.generateEventId(),
      userId: event.userId!,
      type: event.type!,
      severity: "low",
      details: event.details || {},
      ipAddress: event.ipAddress!,
      userAgent: event.userAgent!,
      timestamp: new Date(),
      resolved: false,
    }

    // Run threat detection rules
    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue

      const threat = await this.evaluateRule(rule, securityEvent)
      if (threat) {
        securityEvent.severity = this.escalateSeverity(securityEvent.severity, threat.severity)
        securityEvent.details.threats = securityEvent.details.threats || []
        securityEvent.details.threats.push(threat)
      }
    }

    // Store event
    this.events.push(securityEvent)

    // Trigger alerts for high/critical severity
    if (securityEvent.severity === "high" || securityEvent.severity === "critical") {
      await this.triggerSecurityAlert(securityEvent)
    }

    return securityEvent
  }

  private async evaluateRule(rule: ThreatRule, event: SecurityEvent): Promise<any> {
    switch (rule.type) {
      case "rate_limit":
        return this.evaluateRateLimit(rule, event)
      case "geo_location":
        return this.evaluateGeoLocation(rule, event)
      case "device_fingerprint":
        return this.evaluateDeviceFingerprint(rule, event)
      case "behavior_analysis":
        return this.evaluateBehaviorAnalysis(rule, event)
      default:
        return null
    }
  }

  private evaluateRateLimit(rule: ThreatRule, event: SecurityEvent): any {
    if (event.type !== "failed_login") return null

    const recentEvents = this.events.filter(
      (e) =>
        e.userId === event.userId &&
        e.type === "failed_login" &&
        e.timestamp.getTime() > Date.now() - rule.config.timeWindow,
    )

    if (recentEvents.length >= rule.config.maxAttempts) {
      return {
        ruleId: rule.id,
        severity: "high",
        message: `Brute force attack detected: ${recentEvents.length} failed attempts`,
        action: "block_user",
        duration: rule.config.blockDuration,
      }
    }

    return null
  }

  private evaluateGeoLocation(rule: ThreatRule, event: SecurityEvent): any {
    // Simplified geo-location check
    // In production, use proper IP geolocation service
    const suspiciousCountries = ["CN", "RU", "KP", "IR"]
    const eventCountry = this.getCountryFromIP(event.ipAddress)

    if (suspiciousCountries.includes(eventCountry)) {
      return {
        ruleId: rule.id,
        severity: "medium",
        message: `Login from suspicious location: ${eventCountry}`,
        action: "require_mfa",
      }
    }

    return null
  }

  private evaluateDeviceFingerprint(rule: ThreatRule, event: SecurityEvent): any {
    const deviceFingerprint = this.generateDeviceFingerprint(event.userAgent, event.ipAddress)
    const knownDevices = this.getUserKnownDevices(event.userId)

    if (!knownDevices.includes(deviceFingerprint)) {
      return {
        ruleId: rule.id,
        severity: "medium",
        message: "Login from new device detected",
        action: rule.config.requireMFAForNewDevices ? "require_mfa" : "notify_user",
        deviceFingerprint,
      }
    }

    return null
  }

  private evaluateBehaviorAnalysis(rule: ThreatRule, event: SecurityEvent): any {
    // Simplified behavior analysis
    // In production, use ML models for behavior analysis
    const userEvents = this.events.filter((e) => e.userId === event.userId)
    const avgEventsPerHour = userEvents.length / (7 * 24) // Last 7 days

    const currentHourEvents = userEvents.filter((e) => e.timestamp.getTime() > Date.now() - 60 * 60 * 1000).length

    if (currentHourEvents > avgEventsPerHour * 5) {
      return {
        ruleId: rule.id,
        severity: "medium",
        message: "Unusual activity pattern detected",
        action: "monitor",
      }
    }

    return null
  }

  private generateEventId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private escalateSeverity(current: string, new_severity: string): string {
    const levels = { low: 1, medium: 2, high: 3, critical: 4 }
    return levels[new_severity] > levels[current] ? new_severity : current
  }

  private async triggerSecurityAlert(event: SecurityEvent): Promise<void> {
    // In production, send alerts via email, Slack, PagerDuty, etc.
    console.log("🚨 SECURITY ALERT:", {
      eventId: event.id,
      severity: event.severity,
      type: event.type,
      userId: event.userId,
      details: event.details,
    })

    // Store alert in database
    // Send notifications to security team
    // Trigger automated responses if configured
  }

  private getCountryFromIP(ipAddress: string): string {
    // Simplified - in production use proper IP geolocation
    return "US"
  }

  private generateDeviceFingerprint(userAgent: string, ipAddress: string): string {
    return createHash("sha256")
      .update(userAgent + ipAddress)
      .digest("hex")
      .substring(0, 16)
  }

  private getUserKnownDevices(userId: string): string[] {
    // In production, fetch from database
    return []
  }

  getSecurityEvents(userId?: string, limit = 100): SecurityEvent[] {
    let events = this.events
    if (userId) {
      events = events.filter((e) => e.userId === userId)
    }
    return events.slice(-limit)
  }

  getThreatRules(): ThreatRule[] {
    return Array.from(this.rules.values())
  }

  updateThreatRule(ruleId: string, updates: Partial<ThreatRule>): void {
    const rule = this.rules.get(ruleId)
    if (rule) {
      this.rules.set(ruleId, { ...rule, ...updates })
    }
  }
}

export const threatDetection = new ThreatDetectionEngine()

function createHash(algorithm: string) {
  // Simplified hash function for browser compatibility
  return {
    update: (data: string) => ({
      digest: (encoding: string) => btoa(data).substring(0, 32),
    }),
  }
}
