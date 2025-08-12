import { type NextRequest, NextResponse } from "next/server"
import { requirePermissions } from "@/lib/rbac/middleware"
import { PERMISSIONS } from "@/lib/rbac/permissions"
import { reportEngine } from "@/lib/reporting/report-engine"

export async function POST(request: NextRequest) {
  try {
    const rbac = await requirePermissions(request, [PERMISSIONS.REPORTS_CREATE])
    if (!rbac.success) {
      return NextResponse.json({ error: rbac.error }, { status: 403 })
    }

    const body = await request.json()
    const { templateId, parameters = {} } = body

    if (!templateId) {
      return NextResponse.json({ error: "Template ID is required" }, { status: 400 })
    }

    const reportData = await reportEngine.generateReport(templateId, parameters, rbac.user!.userId, rbac.user!.tenantId)

    return NextResponse.json({ report: reportData })
  } catch (error) {
    console.error("Report generation API error:", error)
    return NextResponse.json({ error: "Failed to generate report" }, { status: 500 })
  }
}
