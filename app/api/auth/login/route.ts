import { type NextRequest, NextResponse } from "next/server"
import { createServerSupabaseClient } from "@/lib/database/supabase"
import { loginRateLimiter } from "@/lib/security/rate-limiter"
import { inputSanitizer } from "@/lib/security/input-sanitizer"
import { auditLogger } from "@/lib/security/audit-logger"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()
    const clientIP = request.ip || "unknown"
    const userAgent = request.headers.get("user-agent") || "unknown"

    // Rate limiting
    const identifier = `login_${clientIP}`
    if (loginRateLimiter.isRateLimited(identifier)) {
      const remainingTime = loginRateLimiter.getRemainingTime(identifier)
      return NextResponse.json(
        { error: `Too many attempts. Try again in ${Math.ceil(remainingTime / 60)} minutes.` },
        { status: 429 },
      )
    }

    // Input sanitization
    const sanitizedEmail = inputSanitizer.sanitizeEmail(email)
    if (!sanitizedEmail) {
      return NextResponse.json({ error: "Invalid email format" }, { status: 400 })
    }

    loginRateLimiter.recordAttempt(identifier)

    const supabase = createServerSupabaseClient()

    // Get user with tenant info
    const { data: user, error } = await supabase
      .from("users")
      .select(`
        *,
        tenants (
          id,
          name,
          subscription_tier,
          is_active
        )
      `)
      .eq("email", sanitizedEmail)
      .eq("is_active", true)
      .single()

    if (error || !user) {
      await auditLogger.log({
        tenantId: "system",
        userId: "anonymous",
        action: "login_failed",
        resourceType: "user",
        resourceId: sanitizedEmail,
        ipAddress: clientIP,
        userAgent,
        newValues: { reason: "user_not_found" },
      })
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash)
    if (!isValidPassword) {
      await auditLogger.log({
        tenantId: user.tenant_id,
        userId: user.id,
        action: "login_failed",
        resourceType: "user",
        resourceId: user.id,
        ipAddress: clientIP,
        userAgent,
        newValues: { reason: "invalid_password" },
      })
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    // Check tenant status
    if (!user.tenants?.is_active) {
      return NextResponse.json({ error: "Account suspended" }, { status: 403 })
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.id,
        tenantId: user.tenant_id,
        role: user.role,
        email: user.email,
      },
      process.env.JWT_SECRET!,
      { expiresIn: "24h" },
    )

    // Update last login
    await supabase.from("users").update({ last_login: new Date().toISOString() }).eq("id", user.id)

    // Log successful login
    await auditLogger.log({
      tenantId: user.tenant_id,
      userId: user.id,
      action: "login_success",
      resourceType: "user",
      resourceId: user.id,
      ipAddress: clientIP,
      userAgent,
    })

    loginRateLimiter.reset(identifier)

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenant_id,
        tenant: user.tenants,
      },
    })

    // Set HTTP-only cookie
    response.cookies.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 24 * 60 * 60, // 24 hours
    })

    return response
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
