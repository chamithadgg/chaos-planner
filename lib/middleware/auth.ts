import type { NextRequest } from "next/server"
import jwt from "jsonwebtoken"
import { createServerSupabaseClient } from "@/lib/database/supabase"

interface AuthResult {
  success: boolean
  user?: {
    userId: string
    tenantId: string
    role: string
    email: string
  }
  error?: string
}

export async function verifyAuth(request: NextRequest): Promise<AuthResult> {
  try {
    const token = request.cookies.get("auth-token")?.value

    if (!token) {
      return { success: false, error: "No authentication token" }
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any

    // Verify user still exists and is active
    const supabase = createServerSupabaseClient()
    const { data: user, error } = await supabase
      .from("users")
      .select("id, tenant_id, role, email, is_active")
      .eq("id", decoded.userId)
      .eq("is_active", true)
      .single()

    if (error || !user) {
      return { success: false, error: "Invalid user" }
    }

    return {
      success: true,
      user: {
        userId: user.id,
        tenantId: user.tenant_id,
        role: user.role,
        email: user.email,
      },
    }
  } catch (error) {
    return { success: false, error: "Invalid token" }
  }
}

export function requireRole(allowedRoles: string[]) {
  return async (request: NextRequest): Promise<AuthResult> => {
    const auth = await verifyAuth(request)

    if (!auth.success) {
      return auth
    }

    if (!allowedRoles.includes(auth.user!.role)) {
      return { success: false, error: "Insufficient permissions" }
    }

    return auth
  }
}
