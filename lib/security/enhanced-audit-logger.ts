import { createServerSupabaseClient } from "@/lib/database/supabase"
import { COMPLIANCE_FRAMEWORKS, type ComplianceFramework } from "@/lib/compliance/frameworks"

export interface EnhancedAuditLogEntry {
  tenantId: string
  userId: string
  sessionId?: string
  action: string
  resourceType: string
  resourceId: string
  oldValues?: any
  newValues?: any
  ipAddress?: string
  userAgent?: string
  geolocation?: {
    country?: string
    region?: string
    city?: string
  }
  riskLevel: "low" | "medium" | "high" | "critical"
  complianceFrameworks: ComplianceFramework[]
  metadata?: {
    requestId?: string
    apiVersion?: string
    clientVersion?: string
    duration?: number
    errorCode?: string
    dataClassification?: "public" | "internal" | "confidential" | "restricted"
  }
}

export interface AuditSearchFilters {
  tenantId?: string
  userId?: string
  action?: string
  resourceType?: string
  resourceId?: string
  riskLevel?: string
  complianceFramework?: ComplianceFramework
  startDate?: Date
  endDate?: Date
  ipAddress?: string
  limit?: number
  offset?: number
}

class EnhancedAuditLogger {
  private supabase = createServerSupabaseClient()

  async log(entry: EnhancedAuditLogEntry): Promise<void> {
    try {
      // Determine compliance frameworks based on action
      const frameworks = this.determineComplianceFrameworks(entry.action, entry.resourceType)

      // Calculate risk level if not provided
      const riskLevel = entry.riskLevel || this.calculateRiskLevel(entry.action, entry.resourceType)

      const auditEntry = {
        tenant_id: entry.tenantId,
        user_id: entry.userId,
        session_id: entry.sessionId,
        action: entry.action,
        resource_type: entry.resourceType,
        resource_id: entry.resourceId,
        old_values: entry.oldValues || null,
        new_values: entry.newValues || null,
        ip_address: entry.ipAddress || null,
        user_agent: entry.userAgent || null,
        geolocation: entry.geolocation || null,
        risk_level: riskLevel,
        compliance_frameworks: frameworks,
        metadata: entry.metadata || null,
      }

      await this.supabase.from("enhanced_audit_logs").insert(auditEntry)

      // Check for compliance violations
      await this.checkComplianceViolations(auditEntry)

      // Trigger real-time alerts if needed
      await this.triggerRealTimeAlerts(auditEntry)
    } catch (error) {
      console.error("Enhanced audit logging failed:", error)
      // Fallback to basic logging
      await this.fallbackLog(entry)
    }
  }

  private determineComplianceFrameworks(action: string, resourceType: string): ComplianceFramework[] {
    const frameworks: ComplianceFramework[] = []

    // GDPR - applies to personal data operations
    if (
      action.includes("data_") ||
      action.includes("user_") ||
      action.includes("consent") ||
      resourceType === "user" ||
      resourceType === "personal_data"
    ) {
      frameworks.push("GDPR")
    }

    // SOX - applies to financial and system configuration data
    if (
      action.includes("financial_") ||
      action.includes("role_") ||
      action.includes("permission_") ||
      action.includes("configuration_") ||
      resourceType === "financial_data" ||
      resourceType === "system_config"
    ) {
      frameworks.push("SOX")
    }

    // HIPAA - applies to health information
    if (action.includes("phi_") || resourceType === "health_data") {
      frameworks.push("HIPAA")
    }

    // ISO27001 - applies to security events
    if (
      action.includes("security_") ||
      action.includes("incident_") ||
      action.includes("vulnerability_") ||
      resourceType === "security_event"
    ) {
      frameworks.push("ISO27001")
    }

    return frameworks.length > 0 ? frameworks : ["ISO27001"] // Default to ISO27001
  }

  private calculateRiskLevel(action: string, resourceType: string): "low" | "medium" | "high" | "critical" {
    // Critical risk actions
    if (
      action.includes("delete") ||
      action.includes("admin_") ||
      action.includes("privilege_") ||
      action.includes("security_breach") ||
      resourceType === "system_config"
    ) {
      return "critical"
    }

    // High risk actions
    if (
      action.includes("role_change") ||
      action.includes("permission_") ||
      action.includes("export") ||
      action.includes("backup") ||
      resourceType === "financial_data"
    ) {
      return "high"
    }

    // Medium risk actions
    if (
      action.includes("update") ||
      action.includes("modify") ||
      action.includes("access") ||
      resourceType === "user" ||
      resourceType === "project"
    ) {
      return "medium"
    }

    return "low"
  }

  private async checkComplianceViolations(entry: any): Promise<void> {
    try {
      // Check for suspicious patterns
      const violations = []

      // Multiple failed login attempts
      if (entry.action === "login_failed") {
        const recentFailures = await this.supabase
          .from("enhanced_audit_logs")
          .select("id")
          .eq("user_id", entry.user_id)
          .eq("action", "login_failed")
          .gte("created_at", new Date(Date.now() - 15 * 60 * 1000).toISOString()) // Last 15 minutes
          .limit(5)

        if (recentFailures.data && recentFailures.data.length >= 5) {
          violations.push({
            type: "excessive_failed_logins",
            severity: "high",
            description: "Multiple failed login attempts detected",
          })
        }
      }

      // Unusual data export activity
      if (entry.action.includes("export") && entry.risk_level === "high") {
        const recentExports = await this.supabase
          .from("enhanced_audit_logs")
          .select("id")
          .eq("user_id", entry.user_id)
          .ilike("action", "%export%")
          .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // Last 24 hours

        if (recentExports.data && recentExports.data.length >= 3) {
          violations.push({
            type: "unusual_export_activity",
            severity: "critical",
            description: "Unusual data export activity detected",
          })
        }
      }

      // Log violations
      if (violations.length > 0) {
        await this.supabase.from("compliance_violations").insert(
          violations.map((violation) => ({
            tenant_id: entry.tenant_id,
            user_id: entry.user_id,
            audit_log_id: entry.id,
            violation_type: violation.type,
            severity: violation.severity,
            description: violation.description,
            status: "open",
          })),
        )
      }
    } catch (error) {
      console.error("Compliance violation check failed:", error)
    }
  }

  private async triggerRealTimeAlerts(entry: any): Promise<void> {
    try {
      if (entry.risk_level === "critical") {
        // Send immediate alert to security team
        await this.sendSecurityAlert({
          type: "critical_action",
          message: `Critical action performed: ${entry.action} by user ${entry.user_id}`,
          entry,
        })
      }

      if (entry.action === "data_breach" || entry.action === "security_incident") {
        // Trigger incident response
        await this.triggerIncidentResponse(entry)
      }
    } catch (error) {
      console.error("Real-time alert failed:", error)
    }
  }

  private async sendSecurityAlert(alert: any): Promise<void> {
    // Integration with alerting system (email, Slack, etc.)
    console.log("Security Alert:", alert)
  }

  private async triggerIncidentResponse(entry: any): Promise<void> {
    // Integration with incident response system
    console.log("Incident Response Triggered:", entry)
  }

  private async fallbackLog(entry: EnhancedAuditLogEntry): Promise<void> {
    try {
      // Fallback to basic audit_logs table
      await this.supabase.from("audit_logs").insert({
        tenant_id: entry.tenantId,
        user_id: entry.userId,
        action: entry.action,
        resource_type: entry.resourceType,
        resource_id: entry.resourceId,
        old_values: entry.oldValues || null,
        new_values: entry.newValues || null,
        ip_address: entry.ipAddress || null,
        user_agent: entry.userAgent || null,
      })
    } catch (error) {
      console.error("Fallback audit logging failed:", error)
    }
  }

  async searchAuditTrail(filters: AuditSearchFilters) {
    try {
      let query = this.supabase
        .from("enhanced_audit_logs")
        .select(`
          *,
          user:users(id, name, email)
        `)
        .order("created_at", { ascending: false })

      if (filters.tenantId) query = query.eq("tenant_id", filters.tenantId)
      if (filters.userId) query = query.eq("user_id", filters.userId)
      if (filters.action) query = query.ilike("action", `%${filters.action}%`)
      if (filters.resourceType) query = query.eq("resource_type", filters.resourceType)
      if (filters.resourceId) query = query.eq("resource_id", filters.resourceId)
      if (filters.riskLevel) query = query.eq("risk_level", filters.riskLevel)
      if (filters.complianceFramework) {
        query = query.contains("compliance_frameworks", [filters.complianceFramework])
      }
      if (filters.startDate) query = query.gte("created_at", filters.startDate.toISOString())
      if (filters.endDate) query = query.lte("created_at", filters.endDate.toISOString())
      if (filters.ipAddress) query = query.eq("ip_address", filters.ipAddress)

      const limit = filters.limit || 100
      const offset = filters.offset || 0
      query = query.range(offset, offset + limit - 1)

      const { data, error } = await query

      if (error) throw error

      return { success: true, data }
    } catch (error) {
      console.error("Audit trail search failed:", error)
      return { success: false, error: "Failed to search audit trail" }
    }
  }

  async generateComplianceReport(tenantId: string, framework: ComplianceFramework, startDate: Date, endDate: Date) {
    try {
      const frameworkConfig = COMPLIANCE_FRAMEWORKS[framework]

      // Get audit logs for the framework
      const { data: auditLogs } = await this.supabase
        .from("enhanced_audit_logs")
        .select("*")
        .eq("tenant_id", tenantId)
        .contains("compliance_frameworks", [framework])
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString())

      // Get compliance violations
      const { data: violations } = await this.supabase
        .from("compliance_violations")
        .select("*")
        .eq("tenant_id", tenantId)
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString())

      // Generate report
      const report = {
        framework,
        frameworkName: frameworkConfig.name,
        period: { startDate, endDate },
        summary: {
          totalAuditEvents: auditLogs?.length || 0,
          totalViolations: violations?.length || 0,
          criticalEvents: auditLogs?.filter((log) => log.risk_level === "critical").length || 0,
          highRiskEvents: auditLogs?.filter((log) => log.risk_level === "high").length || 0,
        },
        auditEvents: auditLogs || [],
        violations: violations || [],
        complianceScore: this.calculateComplianceScore(auditLogs || [], violations || []),
        recommendations: this.generateRecommendations(framework, violations || []),
      }

      return { success: true, report }
    } catch (error) {
      console.error("Compliance report generation failed:", error)
      return { success: false, error: "Failed to generate compliance report" }
    }
  }

  private calculateComplianceScore(auditLogs: any[], violations: any[]): number {
    if (auditLogs.length === 0) return 100

    const violationWeight = violations.reduce((weight, violation) => {
      switch (violation.severity) {
        case "critical":
          return weight + 10
        case "high":
          return weight + 5
        case "medium":
          return weight + 2
        case "low":
          return weight + 1
        default:
          return weight + 1
      }
    }, 0)

    const score = Math.max(0, 100 - (violationWeight / auditLogs.length) * 100)
    return Math.round(score)
  }

  private generateRecommendations(framework: ComplianceFramework, violations: any[]): string[] {
    const recommendations: string[] = []

    if (violations.some((v) => v.violation_type === "excessive_failed_logins")) {
      recommendations.push("Implement stronger password policies and account lockout mechanisms")
      recommendations.push("Consider implementing multi-factor authentication")
    }

    if (violations.some((v) => v.violation_type === "unusual_export_activity")) {
      recommendations.push("Review data export permissions and implement approval workflows")
      recommendations.push("Monitor data export activities more closely")
    }

    if (framework === "GDPR") {
      recommendations.push("Ensure all personal data processing has proper legal basis")
      recommendations.push("Implement data retention policies and automated deletion")
    }

    if (framework === "SOX") {
      recommendations.push("Strengthen segregation of duties for financial data access")
      recommendations.push("Implement change management processes for system configurations")
    }

    return recommendations
  }
}

export const enhancedAuditLogger = new EnhancedAuditLogger()
