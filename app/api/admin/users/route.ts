import { type NextRequest, NextResponse } from "next/server"
import { requirePermissions } from "@/lib/rbac/middleware"
import { PERMISSIONS } from "@/lib/rbac/permissions"
import { createServerSupabaseClient } from "@/lib/database/supabase"
import { auditLogger } from "@/lib/security/audit-logger"
import { inputSanitizer } from "@/lib/security/input-sanitizer"
import bcrypt from "bcryptjs"

export async function GET(request: NextRequest) {
  try {
    const rbac = await requirePermissions(request, [PERMISSIONS.USER_READ])
    if (!rbac.success) {
      return NextResponse.json({ error: rbac.error }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const role = searchParams.get("role")
    const isActive = searchParams.get("isActive")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    const supabase = createServerSupabaseClient()

    let query = supabase
      .from("users")
      .select(`
        id,
        email,
        name,
        role,
        avatar_url,
        is_active,
        last_login,
        created_at,
        tenants (
          id,
          name,
          subscription_tier
        )
      `)
      .eq("tenant_id", rbac.user!.tenantId)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1)

    if (role) query = query.eq("role", role)
    if (isActive !== null) query = query.eq("is_active", isActive === "true")

    const { data: users, error } = await query

    if (error) {
      console.error("Users fetch error:", error)
      return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
    }

    return NextResponse.json({ users })
  } catch (error) {
    console.error("Users API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const rbac = await requirePermissions(request, [PERMISSIONS.USER_CREATE])
    if (!rbac.success) {
      return NextResponse.json({ error: rbac.error }, { status: 403 })
    }

    const body = await request.json()
    const { email, name, role = "member", sendInvite = true } = body

    // Input validation
    const sanitizedEmail = inputSanitizer.sanitizeEmail(email)
    const sanitizedName = inputSanitizer.sanitizeString(name)

    if (!sanitizedEmail || !sanitizedName) {
      return NextResponse.json({ error: "Invalid email or name" }, { status: 400 })
    }

    const supabase = createServerSupabaseClient()

    // Check if user already exists
    const { data: existingUser } = await supabase.from("users").select("id").eq("email", sanitizedEmail).single()

    if (existingUser) {
      return NextResponse.json({ error: "User already exists" }, { status: 409 })
    }

    // Generate temporary password
    const tempPassword = Math.random().toString(36).slice(-12)
    const hashedPassword = await bcrypt.hash(tempPassword, 12)

    const { data: user, error } = await supabase
      .from("users")
      .insert({
        email: sanitizedEmail,
        name: sanitizedName,
        password_hash: hashedPassword,
        tenant_id: rbac.user!.tenantId,
        role,
        is_active: true,
      })
      .select(`
        id,
        email,
        name,
        role,
        is_active,
        created_at
      `)
      .single()

    if (error) {
      console.error("User creation error:", error)
      return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
    }

    // Audit log
    await auditLogger.log({
      tenantId: rbac.user!.tenantId,
      userId: rbac.user!.userId,
      action: "user_created",
      resourceType: "user",
      resourceId: user.id,
      newValues: { email: sanitizedEmail, name: sanitizedName, role },
    })

    // TODO: Send invitation email with temporary password
    if (sendInvite) {
      // Email service integration would go here
      console.log(`Send invitation to ${sanitizedEmail} with temp password: ${tempPassword}`)
    }

    return NextResponse.json({ user, tempPassword: sendInvite ? undefined : tempPassword }, { status: 201 })
  } catch (error) {
    console.error("User creation API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
