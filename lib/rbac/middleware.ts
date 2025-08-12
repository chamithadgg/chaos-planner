import type { NextRequest } from "next/server"
import { verifyAuth } from "@/lib/middleware/auth"
import { PermissionChecker, type Permission, type RoleType } from "./permissions"

interface RBACResult {
  success: boolean
  user?: {
    userId: string
    tenantId: string
    role: RoleType
    email: string
    permissions: PermissionChecker
  }
  error?: string
}

export async function requirePermissions(request: NextRequest, requiredPermissions: Permission[]): Promise<RBACResult> {
  try {
    const auth = await verifyAuth(request)
    if (!auth.success) {
      return { success: false, error: auth.error }
    }

    const permissions = new PermissionChecker(auth.user!.role as RoleType)

    if (!permissions.hasAllPermissions(requiredPermissions)) {
      return { success: false, error: "Insufficient permissions" }
    }

    return {
      success: true,
      user: {
        ...auth.user!,
        role: auth.user!.role as RoleType,
        permissions,
      },
    }
  } catch (error) {
    return { success: false, error: "Permission check failed" }
  }
}

export async function requireAnyPermission(
  request: NextRequest,
  requiredPermissions: Permission[],
): Promise<RBACResult> {
  try {
    const auth = await verifyAuth(request)
    if (!auth.success) {
      return { success: false, error: auth.error }
    }

    const permissions = new PermissionChecker(auth.user!.role as RoleType)

    if (!permissions.hasAnyPermission(requiredPermissions)) {
      return { success: false, error: "Insufficient permissions" }
    }

    return {
      success: true,
      user: {
        ...auth.user!,
        role: auth.user!.role as RoleType,
        permissions,
      },
    }
  } catch (error) {
    return { success: false, error: "Permission check failed" }
  }
}

export function createTenantIsolationMiddleware() {
  return async (request: NextRequest, resourceTenantId: string): Promise<boolean> => {
    const auth = await verifyAuth(request)
    if (!auth.success) return false

    // Super admins can access any tenant
    if (auth.user!.role === "super_admin") return true

    // Regular users can only access their own tenant
    return auth.user!.tenantId === resourceTenantId
  }
}
