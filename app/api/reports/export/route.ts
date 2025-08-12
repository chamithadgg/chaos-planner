import { type NextRequest, NextResponse } from "next/server"
import { requirePermissions } from "@/lib/rbac/middleware"
import { PERMISSIONS } from "@/lib/rbac/permissions"
import { reportEngine } from "@/lib/reporting/report-engine"

export async function POST(request: NextRequest) {
  try {
    const rbac = await requirePermissions(request, [PERMISSIONS.ANALYTICS_EXPORT])
    if (!rbac.success) {
      return NextResponse.json({ error: rbac.error }, { status: 403 })
    }

    const body = await request.json()
    const { reportData, format = "csv" } = body

    if (!reportData) {
      return NextResponse.json({ error: "Report data is required" }, { status: 400 })
    }

    const result = await reportEngine.exportReport(reportData, format, rbac.user!.userId, rbac.user!.tenantId)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    return NextResponse.json({ downloadUrl: result.downloadUrl })
  } catch (error) {
    console.error("Report export API error:", error)
    return NextResponse.json({ error: "Failed to export report" }, { status: 500 })
  }
}
