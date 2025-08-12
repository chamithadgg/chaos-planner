export const PERMISSIONS = {
  // User Management
  USER_CREATE: "user:create",
  USER_READ: "user:read",
  USER_UPDATE: "user:update",
  USER_DELETE: "user:delete",
  USER_INVITE: "user:invite",
  USER_MANAGE_ROLES: "user:manage_roles",

  // Project Management
  PROJECT_CREATE: "project:create",
  PROJECT_READ: "project:read",
  PROJECT_UPDATE: "project:update",
  PROJECT_DELETE: "project:delete",
  PROJECT_ARCHIVE: "project:archive",
  PROJECT_MANAGE_MEMBERS: "project:manage_members",

  // Task Management
  TASK_CREATE: "task:create",
  TASK_READ: "task:read",
  TASK_UPDATE: "task:update",
  TASK_DELETE: "task:delete",
  TASK_ASSIGN: "task:assign",
  TASK_BULK_OPERATIONS: "task:bulk_operations",

  // Analytics & Reporting
  ANALYTICS_VIEW: "analytics:view",
  ANALYTICS_EXPORT: "analytics:export",
  REPORTS_CREATE: "reports:create",
  REPORTS_SHARE: "reports:share",

  // Tenant Management
  TENANT_SETTINGS: "tenant:settings",
  TENANT_BILLING: "tenant:billing",
  TENANT_INTEGRATIONS: "tenant:integrations",
  TENANT_AUDIT_LOGS: "tenant:audit_logs",

  // System Administration
  SYSTEM_ADMIN: "system:admin",
  SYSTEM_MONITORING: "system:monitoring",
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

export const ROLES = {
  SUPER_ADMIN: {
    name: "Super Admin",
    description: "Full system access across all tenants",
    permissions: Object.values(PERMISSIONS),
    isSystemRole: true,
  },
  TENANT_ADMIN: {
    name: "Tenant Admin",
    description: "Full access within tenant",
    permissions: [
      PERMISSIONS.USER_CREATE,
      PERMISSIONS.USER_READ,
      PERMISSIONS.USER_UPDATE,
      PERMISSIONS.USER_DELETE,
      PERMISSIONS.USER_INVITE,
      PERMISSIONS.USER_MANAGE_ROLES,
      PERMISSIONS.PROJECT_CREATE,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_UPDATE,
      PERMISSIONS.PROJECT_DELETE,
      PERMISSIONS.PROJECT_ARCHIVE,
      PERMISSIONS.PROJECT_MANAGE_MEMBERS,
      PERMISSIONS.TASK_CREATE,
      PERMISSIONS.TASK_READ,
      PERMISSIONS.TASK_UPDATE,
      PERMISSIONS.TASK_DELETE,
      PERMISSIONS.TASK_ASSIGN,
      PERMISSIONS.TASK_BULK_OPERATIONS,
      PERMISSIONS.ANALYTICS_VIEW,
      PERMISSIONS.ANALYTICS_EXPORT,
      PERMISSIONS.REPORTS_CREATE,
      PERMISSIONS.REPORTS_SHARE,
      PERMISSIONS.TENANT_SETTINGS,
      PERMISSIONS.TENANT_BILLING,
      PERMISSIONS.TENANT_INTEGRATIONS,
      PERMISSIONS.TENANT_AUDIT_LOGS,
    ],
    isSystemRole: false,
  },
  PROJECT_MANAGER: {
    name: "Project Manager",
    description: "Manage projects and teams",
    permissions: [
      PERMISSIONS.USER_READ,
      PERMISSIONS.USER_INVITE,
      PERMISSIONS.PROJECT_CREATE,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_UPDATE,
      PERMISSIONS.PROJECT_MANAGE_MEMBERS,
      PERMISSIONS.TASK_CREATE,
      PERMISSIONS.TASK_READ,
      PERMISSIONS.TASK_UPDATE,
      PERMISSIONS.TASK_DELETE,
      PERMISSIONS.TASK_ASSIGN,
      PERMISSIONS.ANALYTICS_VIEW,
      PERMISSIONS.REPORTS_CREATE,
    ],
    isSystemRole: false,
  },
  TEAM_LEAD: {
    name: "Team Lead",
    description: "Lead team members and manage tasks",
    permissions: [
      PERMISSIONS.USER_READ,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.PROJECT_UPDATE,
      PERMISSIONS.TASK_CREATE,
      PERMISSIONS.TASK_READ,
      PERMISSIONS.TASK_UPDATE,
      PERMISSIONS.TASK_DELETE,
      PERMISSIONS.TASK_ASSIGN,
      PERMISSIONS.ANALYTICS_VIEW,
    ],
    isSystemRole: false,
  },
  MEMBER: {
    name: "Member",
    description: "Standard team member access",
    permissions: [
      PERMISSIONS.USER_READ,
      PERMISSIONS.PROJECT_READ,
      PERMISSIONS.TASK_CREATE,
      PERMISSIONS.TASK_READ,
      PERMISSIONS.TASK_UPDATE,
      PERMISSIONS.ANALYTICS_VIEW,
    ],
    isSystemRole: false,
  },
  VIEWER: {
    name: "Viewer",
    description: "Read-only access",
    permissions: [PERMISSIONS.USER_READ, PERMISSIONS.PROJECT_READ, PERMISSIONS.TASK_READ, PERMISSIONS.ANALYTICS_VIEW],
    isSystemRole: false,
  },
} as const

export type RoleType = keyof typeof ROLES

export class PermissionChecker {
  private userPermissions: Set<Permission>

  constructor(userRole: RoleType, customPermissions: Permission[] = []) {
    const rolePermissions = ROLES[userRole]?.permissions || []
    this.userPermissions = new Set([...rolePermissions, ...customPermissions])
  }

  hasPermission(permission: Permission): boolean {
    return this.userPermissions.has(permission) || this.userPermissions.has(PERMISSIONS.SYSTEM_ADMIN)
  }

  hasAnyPermission(permissions: Permission[]): boolean {
    return permissions.some((permission) => this.hasPermission(permission))
  }

  hasAllPermissions(permissions: Permission[]): boolean {
    return permissions.every((permission) => this.hasPermission(permission))
  }

  canAccessResource(resourceType: string, action: string): boolean {
    const permission = `${resourceType}:${action}` as Permission
    return this.hasPermission(permission)
  }
}
