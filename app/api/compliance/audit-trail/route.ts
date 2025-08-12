import { type NextRequest, NextResponse } from "next/server"
import { requirePermissions } from "@/lib/rbac/middleware"
import { PERMISSIONS } from "@/lib/rbac/permissions"
import { enhancedAuditLogger, type AuditSearchFilters } from "@/lib/security/enhanced-audit-logger"
import type { ComplianceFramework } from "@/lib/compliance/frameworks"

export async function GET(request: NextRequest) {
  try {
    const rbac = await requirePermissions(request, [PERMISSIONS.TENANT_AUDIT_LOGS])
    if (!rbac.success) {
      return NextResponse.json({ error: rbac.error }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)

    const filters: AuditSearchFilters = {
      tenantId: rbac.user!.tenantId,
      userId: searchParams.get("userId") || undefined,
      action: searchParams.get("action") || undefined,
      resourceType: searchParams.get("resourceType") || undefined,
      resourceId: searchParams.get("resourceId") || undefined,
      riskLevel: searchParams.get("riskLevel") || undefined,
      complianceFramework: (searchParams.get("complianceFramework") as ComplianceFramework) || undefined,
      ipAddress: searchParams.get("ipAddress") || undefined,
      limit: Number.parseInt(searchParams.get("limit") || "100"),
      offset: Number.parseInt(searchParams.get("offset") || "0"),
    }

    // Date filters
    if (searchParams.get("startDate")) {
      filters.startDate = new Date(searchParams.get("startDate")!)
    }
    if (searchParams.get("endDate")) {
      filters.endDate = new Date(searchParams.get("endDate")!)
    }

    const result = await enhancedAuditLogger.searchAuditTrail(filters)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    return NextResponse.json({ auditTrail: result.data })
  } catch (error) {
    console.error("Audit trail API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
