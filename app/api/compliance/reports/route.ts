import { type NextRequest, NextResponse } from "next/server"
import { requirePermissions } from "@/lib/rbac/middleware"
import { PERMISSIONS } from "@/lib/rbac/permissions"
import { enhancedAuditLogger } from "@/lib/security/enhanced-audit-logger"
import type { ComplianceFramework } from "@/lib/compliance/frameworks"

export async function POST(request: NextRequest) {
  try {
    const rbac = await requirePermissions(request, [PERMISSIONS.REPORTS_CREATE])
    if (!rbac.success) {
      return NextResponse.json({ error: rbac.error }, { status: 403 })
    }

    const body = await request.json()
    const { framework, startDate, endDate } = body

    if (!framework || !startDate || !endDate) {
      return NextResponse.json({ error: "Framework, start date, and end date are required" }, { status: 400 })
    }

    const result = await enhancedAuditLogger.generateComplianceReport(
      rbac.user!.tenantId,
      framework as ComplianceFramework,
      new Date(startDate),
      new Date(endDate),
    )

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    // Log report generation
    await enhancedAuditLogger.log({
      tenantId: rbac.user!.tenantId,
      userId: rbac.user!.userId,
      action: "compliance_report_generated",
      resourceType: "compliance_report",
      resourceId: `${framework}_${Date.now()}`,
      riskLevel: "medium",
      complianceFrameworks: [framework as ComplianceFramework],
      newValues: { framework, startDate, endDate },
    })

    return NextResponse.json({ report: result.report })
  } catch (error) {
    console.error("Compliance report API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
