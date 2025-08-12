import { type NextRequest, NextResponse } from "next/server"
import { createServerSupabaseClient } from "@/lib/database/supabase"
import { verifyAuth } from "@/lib/middleware/auth"
import { auditLogger } from "@/lib/security/audit-logger"
import { inputSanitizer } from "@/lib/security/input-sanitizer"

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuth(request)
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId")
    const status = searchParams.get("status")
    const assigneeId = searchParams.get("assigneeId")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    const supabase = createServerSupabaseClient()

    let query = supabase
      .from("tasks")
      .select(`
        *,
        creator:users!creator_id(id, name, email),
        assignee:users!assignee_id(id, name, email),
        project:projects(id, name, color)
      `)
      .eq("tenant_id", auth.user.tenantId)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)

    if (projectId) query = query.eq("project_id", projectId)
    if (status) query = query.eq("status", status)
    if (assigneeId) query = query.eq("assignee_id", assigneeId)

    const { data: tasks, error } = await query

    if (error) {
      console.error("Tasks fetch error:", error)
      return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 })
    }

    return NextResponse.json({ tasks })
  } catch (error) {
    console.error("Tasks API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth(request)
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: 401 })
    }

    const body = await request.json()
    const {
      title,
      description,
      projectId,
      parentId,
      assigneeId,
      priority = "medium",
      eisenhowerQuadrant = "not-urgent-not-important",
      tags = [],
      dueDate,
      scheduledDate,
      estimatedMinutes,
    } = body

    // Input validation and sanitization
    const sanitizedTitle = inputSanitizer.sanitizeTaskTitle(title)
    if (!sanitizedTitle) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 })
    }

    const sanitizedDescription = description ? inputSanitizer.sanitizeDescription(description) : null

    const supabase = createServerSupabaseClient()

    // Verify project access if projectId provided
    if (projectId) {
      const { data: project } = await supabase
        .from("projects")
        .select("id")
        .eq("id", projectId)
        .eq("tenant_id", auth.user.tenantId)
        .single()

      if (!project) {
        return NextResponse.json({ error: "Project not found" }, { status: 404 })
      }
    }

    const taskData = {
      title: sanitizedTitle,
      description: sanitizedDescription,
      project_id: projectId || null,
      parent_id: parentId || null,
      tenant_id: auth.user.tenantId,
      creator_id: auth.user.userId,
      assignee_id: assigneeId || auth.user.userId,
      priority,
      eisenhower_quadrant: eisenhowerQuadrant,
      tags,
      due_date: dueDate ? new Date(dueDate).toISOString() : null,
      scheduled_date: scheduledDate ? new Date(scheduledDate).toISOString() : null,
      estimated_minutes: estimatedMinutes || null,
    }

    const { data: task, error } = await supabase
      .from("tasks")
      .insert(taskData)
      .select(`
        *,
        creator:users!creator_id(id, name, email),
        assignee:users!assignee_id(id, name, email),
        project:projects(id, name, color)
      `)
      .single()

    if (error) {
      console.error("Task creation error:", error)
      return NextResponse.json({ error: "Failed to create task" }, { status: 500 })
    }

    // Audit log
    await auditLogger.log({
      tenantId: auth.user.tenantId,
      userId: auth.user.userId,
      action: "task_created",
      resourceType: "task",
      resourceId: task.id,
      newValues: taskData,
    })

    return NextResponse.json({ task }, { status: 201 })
  } catch (error) {
    console.error("Task creation API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
