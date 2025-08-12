import { createServerSupabaseClient } from "@/lib/database/supabase"

interface AuditLogEntry {
  tenantId: string
  userId: string
  action: string
  resourceType: string
  resourceId: string
  oldValues?: any
  newValues?: any
  ipAddress?: string
  userAgent?: string
}

class AuditLogger {
  async log(entry: AuditLogEntry): Promise<void> {
    try {
      const supabase = createServerSupabaseClient()

      await supabase.from("audit_logs").insert({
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
      console.error("Audit logging failed:", error)
      // Don't throw - audit logging shouldn't break the main operation
    }
  }

  async getAuditTrail(
    tenantId: string,
    filters?: {
      userId?: string
      resourceType?: string
      resourceId?: string
      action?: string
      startDate?: Date
      endDate?: Date
      limit?: number
      offset?: number
    },
  ) {
    try {
      const supabase = createServerSupabaseClient()

      let query = supabase
        .from("audit_logs")
        .select(`
          *,
          user:users(id, name, email)
        `)
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })

      if (filters?.userId) query = query.eq("user_id", filters.userId)
      if (filters?.resourceType) query = query.eq("resource_type", filters.resourceType)
      if (filters?.resourceId) query = query.eq("resource_id", filters.resourceId)
      if (filters?.action) query = query.eq("action", filters.action)
      if (filters?.startDate) query = query.gte("created_at", filters.startDate.toISOString())
      if (filters?.endDate) query = query.lte("created_at", filters.endDate.toISOString())

      const limit = filters?.limit || 100
      const offset = filters?.offset || 0
      query = query.range(offset, offset + limit - 1)

      const { data, error } = await query

      if (error) throw error

      return { success: true, data }
    } catch (error) {
      console.error("Audit trail fetch failed:", error)
      return { success: false, error: "Failed to fetch audit trail" }
    }
  }
}

export const auditLogger = new AuditLogger()
