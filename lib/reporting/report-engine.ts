import { createServerSupabaseClient } from "@/lib/database/supabase"
import { enhancedAuditLogger } from "@/lib/security/enhanced-audit-logger"

export interface ReportTemplate {
  id: string
  name: string
  description: string
  category: "productivity" | "compliance" | "financial" | "operational" | "custom"
  type: "table" | "chart" | "dashboard" | "executive_summary"
  config: {
    dataSource: string
    filters: ReportFilter[]
    groupBy: string[]
    aggregations: ReportAggregation[]
    visualizations: ReportVisualization[]
    scheduling?: ReportSchedule
  }
  permissions: {
    viewRoles: string[]
    editRoles: string[]
    exportRoles: string[]
  }
  createdBy: string
  tenantId: string
  isPublic: boolean
  createdAt: Date
  updatedAt: Date
}

export interface ReportFilter {
  field: string
  operator: "equals" | "not_equals" | "contains" | "starts_with" | "greater_than" | "less_than" | "between" | "in"
  value: any
  label?: string
}

export interface ReportAggregation {
  field: string
  function: "count" | "sum" | "avg" | "min" | "max" | "distinct_count"
  label: string
}

export interface ReportVisualization {
  type: "bar" | "line" | "pie" | "area" | "scatter" | "heatmap" | "table"
  title: string
  xAxis?: string
  yAxis?: string
  groupBy?: string
  config?: any
}

export interface ReportSchedule {
  frequency: "daily" | "weekly" | "monthly" | "quarterly"
  dayOfWeek?: number
  dayOfMonth?: number
  time: string
  recipients: string[]
  format: "pdf" | "csv" | "excel" | "json"
  enabled: boolean
}

export interface ReportData {
  metadata: {
    reportId: string
    generatedAt: Date
    generatedBy: string
    parameters: any
    totalRows: number
    executionTime: number
  }
  data: any[]
  aggregations?: Record<string, any>
  visualizations?: any[]
}

class ReportEngine {
  private supabase = createServerSupabaseClient()

  // Pre-built Report Templates
  private readonly BUILT_IN_TEMPLATES: Partial<ReportTemplate>[] = [
    {
      name: "Team Productivity Report",
      description: "Comprehensive overview of team productivity metrics",
      category: "productivity",
      type: "dashboard",
      config: {
        dataSource: "tasks_with_users",
        filters: [{ field: "created_at", operator: "greater_than", value: "30_days_ago", label: "Last 30 Days" }],
        groupBy: ["assignee_name", "status"],
        aggregations: [
          { field: "id", function: "count", label: "Total Tasks" },
          { field: "estimated_minutes", function: "sum", label: "Estimated Hours" },
          { field: "actual_minutes", function: "sum", label: "Actual Hours" },
        ],
        visualizations: [
          { type: "bar", title: "Tasks by Status", xAxis: "status", yAxis: "count" },
          { type: "line", title: "Daily Completion Trend", xAxis: "date", yAxis: "completed_tasks" },
          { type: "pie", title: "Task Distribution by Priority", groupBy: "priority" },
        ],
      },
      permissions: {
        viewRoles: ["admin", "project_manager", "team_lead"],
        editRoles: ["admin", "project_manager"],
        exportRoles: ["admin", "project_manager", "team_lead"],
      },
    },
    {
      name: "Project Performance Dashboard",
      description: "Executive dashboard showing project health and progress",
      category: "operational",
      type: "executive_summary",
      config: {
        dataSource: "projects_with_metrics",
        filters: [{ field: "is_archived", operator: "equals", value: false, label: "Active Projects Only" }],
        groupBy: ["status", "priority"],
        aggregations: [
          { field: "id", function: "count", label: "Total Projects" },
          { field: "completion_percentage", function: "avg", label: "Average Completion" },
          { field: "budget_used", function: "sum", label: "Total Budget Used" },
        ],
        visualizations: [
          { type: "heatmap", title: "Project Health Matrix", xAxis: "timeline", yAxis: "budget" },
          { type: "area", title: "Budget Utilization Over Time", xAxis: "month", yAxis: "budget_used" },
        ],
      },
      permissions: {
        viewRoles: ["admin", "project_manager"],
        editRoles: ["admin"],
        exportRoles: ["admin", "project_manager"],
      },
    },
    {
      name: "Compliance Audit Report",
      description: "Detailed compliance status and audit trail analysis",
      category: "compliance",
      type: "table",
      config: {
        dataSource: "audit_logs_with_compliance",
        filters: [
          { field: "created_at", operator: "greater_than", value: "90_days_ago", label: "Last 90 Days" },
          { field: "risk_level", operator: "in", value: ["high", "critical"], label: "High Risk Events" },
        ],
        groupBy: ["compliance_framework", "risk_level"],
        aggregations: [
          { field: "id", function: "count", label: "Total Events" },
          { field: "violations", function: "count", label: "Violations" },
        ],
        visualizations: [
          { type: "bar", title: "Events by Compliance Framework", xAxis: "framework", yAxis: "count" },
          { type: "table", title: "Detailed Audit Trail" },
        ],
      },
      permissions: {
        viewRoles: ["admin", "compliance_officer"],
        editRoles: ["admin"],
        exportRoles: ["admin", "compliance_officer"],
      },
    },
  ]

  async createReport(template: Omit<ReportTemplate, "id" | "createdAt" | "updatedAt">): Promise<ReportTemplate> {
    const report: ReportTemplate = {
      ...template,
      id: crypto.randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    await this.supabase.from("report_templates").insert({
      id: report.id,
      name: report.name,
      description: report.description,
      category: report.category,
      type: report.type,
      config: report.config,
      permissions: report.permissions,
      created_by: report.createdBy,
      tenant_id: report.tenantId,
      is_public: report.isPublic,
      created_at: report.createdAt.toISOString(),
      updated_at: report.updatedAt.toISOString(),
    })

    await enhancedAuditLogger.log({
      tenantId: report.tenantId,
      userId: report.createdBy,
      action: "report_template_created",
      resourceType: "report_template",
      resourceId: report.id,
      riskLevel: "low",
      complianceFrameworks: ["ISO27001"],
      newValues: { name: report.name, category: report.category },
    })

    return report
  }

  async generateReport(
    templateId: string,
    parameters: Record<string, any> = {},
    userId: string,
    tenantId: string,
  ): Promise<ReportData> {
    const startTime = Date.now()

    try {
      // Get report template
      const { data: template } = await this.supabase
        .from("report_templates")
        .select("*")
        .eq("id", templateId)
        .eq("tenant_id", tenantId)
        .single()

      if (!template) {
        throw new Error("Report template not found")
      }

      // Execute data query based on template configuration
      const data = await this.executeDataQuery(template.config, parameters, tenantId)

      // Calculate aggregations
      const aggregations = this.calculateAggregations(data, template.config.aggregations)

      // Generate visualizations data
      const visualizations = await this.generateVisualizationData(data, template.config.visualizations)

      const executionTime = Date.now() - startTime

      const reportData: ReportData = {
        metadata: {
          reportId: crypto.randomUUID(),
          generatedAt: new Date(),
          generatedBy: userId,
          parameters,
          totalRows: data.length,
          executionTime,
        },
        data,
        aggregations,
        visualizations,
      }

      // Log report generation
      await enhancedAuditLogger.log({
        tenantId,
        userId,
        action: "report_generated",
        resourceType: "report",
        resourceId: reportData.metadata.reportId,
        riskLevel: "low",
        complianceFrameworks: ["ISO27001"],
        newValues: {
          templateId,
          templateName: template.name,
          rowCount: data.length,
          executionTime,
        },
      })

      return reportData
    } catch (error) {
      console.error("Report generation failed:", error)
      throw error
    }
  }

  private async executeDataQuery(config: any, parameters: any, tenantId: string): Promise<any[]> {
    let query = this.supabase.from(config.dataSource).select("*").eq("tenant_id", tenantId)

    // Apply filters
    for (const filter of config.filters || []) {
      const value = parameters[filter.field] || filter.value
      query = this.applyFilter(query, filter.field, filter.operator, value)
    }

    // Apply date range if specified
    if (parameters.startDate) {
      query = query.gte("created_at", parameters.startDate)
    }
    if (parameters.endDate) {
      query = query.lte("created_at", parameters.endDate)
    }

    const { data, error } = await query.limit(10000) // Reasonable limit

    if (error) throw error
    return data || []
  }

  private applyFilter(query: any, field: string, operator: string, value: any): any {
    switch (operator) {
      case "equals":
        return query.eq(field, value)
      case "not_equals":
        return query.neq(field, value)
      case "contains":
        return query.ilike(field, `%${value}%`)
      case "starts_with":
        return query.ilike(field, `${value}%`)
      case "greater_than":
        return query.gt(field, value)
      case "less_than":
        return query.lt(field, value)
      case "in":
        return query.in(field, Array.isArray(value) ? value : [value])
      default:
        return query
    }
  }

  private calculateAggregations(data: any[], aggregations: ReportAggregation[]): Record<string, any> {
    const results: Record<string, any> = {}

    for (const agg of aggregations) {
      const values = data.map((row) => row[agg.field]).filter((v) => v != null)

      switch (agg.function) {
        case "count":
          results[agg.label] = data.length
          break
        case "sum":
          results[agg.label] = values.reduce((sum, val) => sum + (Number(val) || 0), 0)
          break
        case "avg":
          results[agg.label] =
            values.length > 0 ? values.reduce((sum, val) => sum + (Number(val) || 0), 0) / values.length : 0
          break
        case "min":
          results[agg.label] = values.length > 0 ? Math.min(...values.map(Number)) : 0
          break
        case "max":
          results[agg.label] = values.length > 0 ? Math.max(...values.map(Number)) : 0
          break
        case "distinct_count":
          results[agg.label] = new Set(values).size
          break
      }
    }

    return results
  }

  private async generateVisualizationData(data: any[], visualizations: ReportVisualization[]): Promise<any[]> {
    return visualizations.map((viz) => {
      switch (viz.type) {
        case "bar":
        case "line":
          return this.generateChartData(data, viz)
        case "pie":
          return this.generatePieData(data, viz)
        case "table":
          return { type: "table", title: viz.title, data: data.slice(0, 100) } // Limit table rows
        default:
          return { type: viz.type, title: viz.title, data: [] }
      }
    })
  }

  private generateChartData(data: any[], viz: ReportVisualization): any {
    if (!viz.xAxis || !viz.yAxis) return { type: viz.type, title: viz.title, data: [] }

    const grouped = data.reduce((acc, row) => {
      const key = row[viz.xAxis!]
      if (!acc[key]) acc[key] = []
      acc[key].push(row)
      return acc
    }, {})

    const chartData = Object.entries(grouped).map(([key, rows]: [string, any]) => ({
      [viz.xAxis!]: key,
      [viz.yAxis!]: rows.length, // Simple count, could be enhanced
    }))

    return {
      type: viz.type,
      title: viz.title,
      data: chartData,
      config: { xAxis: viz.xAxis, yAxis: viz.yAxis },
    }
  }

  private generatePieData(data: any[], viz: ReportVisualization): any {
    if (!viz.groupBy) return { type: "pie", title: viz.title, data: [] }

    const grouped = data.reduce((acc, row) => {
      const key = row[viz.groupBy!]
      acc[key] = (acc[key] || 0) + 1
      return acc
    }, {})

    const pieData = Object.entries(grouped).map(([name, value]) => ({ name, value }))

    return {
      type: "pie",
      title: viz.title,
      data: pieData,
    }
  }

  async exportReport(
    reportData: ReportData,
    format: "csv" | "pdf" | "excel" | "json",
    userId: string,
    tenantId: string,
  ): Promise<{ success: boolean; downloadUrl?: string; error?: string }> {
    try {
      let exportData: any
      let filename: string
      let contentType: string

      switch (format) {
        case "csv":
          exportData = this.generateCSV(reportData.data)
          filename = `report-${reportData.metadata.reportId}.csv`
          contentType = "text/csv"
          break
        case "json":
          exportData = JSON.stringify(reportData, null, 2)
          filename = `report-${reportData.metadata.reportId}.json`
          contentType = "application/json"
          break
        case "excel":
          exportData = await this.generateExcel(reportData)
          filename = `report-${reportData.metadata.reportId}.xlsx`
          contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          break
        case "pdf":
          exportData = await this.generatePDF(reportData)
          filename = `report-${reportData.metadata.reportId}.pdf`
          contentType = "application/pdf"
          break
        default:
          throw new Error("Unsupported export format")
      }

      // In a real implementation, you would upload to cloud storage
      // For now, we'll return the data directly
      const downloadUrl = `data:${contentType};base64,${Buffer.from(exportData).toString("base64")}`

      // Log export
      await enhancedAuditLogger.log({
        tenantId,
        userId,
        action: "report_exported",
        resourceType: "report",
        resourceId: reportData.metadata.reportId,
        riskLevel: "medium",
        complianceFrameworks: ["ISO27001"],
        newValues: { format, filename, rowCount: reportData.data.length },
      })

      return { success: true, downloadUrl }
    } catch (error) {
      console.error("Report export failed:", error)
      return { success: false, error: "Export failed" }
    }
  }

  private generateCSV(data: any[]): string {
    if (data.length === 0) return ""

    const headers = Object.keys(data[0])
    const csvRows = [
      headers.join(","),
      ...data.map((row) =>
        headers
          .map((header) => {
            const value = row[header]
            return typeof value === "string" ? `"${value.replace(/"/g, '""')}"` : value
          })
          .join(","),
      ),
    ]

    return csvRows.join("\n")
  }

  private async generateExcel(reportData: ReportData): Promise<string> {
    // In a real implementation, you would use a library like ExcelJS
    // For now, return CSV format as placeholder
    return this.generateCSV(reportData.data)
  }

  private async generatePDF(reportData: ReportData): Promise<string> {
    // In a real implementation, you would use a library like Puppeteer or PDFKit
    // For now, return a simple text representation
    const content = `
Report Generated: ${reportData.metadata.generatedAt}
Total Records: ${reportData.metadata.totalRows}
Execution Time: ${reportData.metadata.executionTime}ms

Data:
${JSON.stringify(reportData.data.slice(0, 10), null, 2)}
${reportData.data.length > 10 ? `... and ${reportData.data.length - 10} more records` : ""}
    `
    return content
  }

  async getBuiltInTemplates(tenantId: string): Promise<ReportTemplate[]> {
    return this.BUILT_IN_TEMPLATES.map((template, index) => ({
      ...template,
      id: `built-in-${index}`,
      tenantId,
      createdBy: "system",
      isPublic: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })) as ReportTemplate[]
  }

  async scheduleReport(
    templateId: string,
    schedule: ReportSchedule,
    userId: string,
    tenantId: string,
  ): Promise<{ success: boolean; scheduleId?: string; error?: string }> {
    try {
      const scheduleId = crypto.randomUUID()

      await this.supabase.from("report_schedules").insert({
        id: scheduleId,
        template_id: templateId,
        tenant_id: tenantId,
        created_by: userId,
        frequency: schedule.frequency,
        day_of_week: schedule.dayOfWeek,
        day_of_month: schedule.dayOfMonth,
        time: schedule.time,
        recipients: schedule.recipients,
        format: schedule.format,
        enabled: schedule.enabled,
        created_at: new Date().toISOString(),
      })

      return { success: true, scheduleId }
    } catch (error) {
      console.error("Report scheduling failed:", error)
      return { success: false, error: "Failed to schedule report" }
    }
  }
}

export const reportEngine = new ReportEngine()
