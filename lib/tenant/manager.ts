import { createServerSupabaseClient } from "@/lib/database/supabase"
import { auditLogger } from "@/lib/security/audit-logger"
import type { Database } from "@/lib/database/types"

type TenantRow = Database["public"]["Tables"]["tenants"]["Row"]
type TenantInsert = Database["public"]["Tables"]["tenants"]["Insert"]
type TenantUpdate = Database["public"]["Tables"]["tenants"]["Update"]

export interface TenantSettings {
  features: {
    advancedAnalytics: boolean
    customBranding: boolean
    ssoIntegration: boolean
    apiAccess: boolean
    auditLogs: boolean
    customFields: boolean
    automations: boolean
    integrations: string[]
  }
  limits: {
    maxUsers: number
    maxProjects: number
    maxTasksPerProject: number
    storageGB: number
    apiCallsPerMonth: number
  }
  branding: {
    logoUrl?: string
    primaryColor?: string
    customDomain?: string
  }
  security: {
    enforceSSO: boolean
    requireMFA: boolean
    sessionTimeout: number
    passwordPolicy: {
      minLength: number
      requireUppercase: boolean
      requireLowercase: boolean
      requireNumbers: boolean
      requireSpecialChars: boolean
    }
  }
}

export const SUBSCRIPTION_TIERS = {
  free: {
    name: "Free",
    maxUsers: 5,
    maxProjects: 10,
    storageGB: 1,
    apiCallsPerMonth: 1000,
    features: {
      advancedAnalytics: false,
      customBranding: false,
      ssoIntegration: false,
      apiAccess: false,
      auditLogs: false,
      customFields: false,
      automations: false,
      integrations: ["basic"],
    },
  },
  pro: {
    name: "Professional",
    maxUsers: 50,
    maxProjects: 100,
    storageGB: 10,
    apiCallsPerMonth: 10000,
    features: {
      advancedAnalytics: true,
      customBranding: true,
      ssoIntegration: false,
      apiAccess: true,
      auditLogs: true,
      customFields: true,
      automations: true,
      integrations: ["basic", "advanced"],
    },
  },
  enterprise: {
    name: "Enterprise",
    maxUsers: -1, // Unlimited
    maxProjects: -1, // Unlimited
    storageGB: 100,
    apiCallsPerMonth: 100000,
    features: {
      advancedAnalytics: true,
      customBranding: true,
      ssoIntegration: true,
      apiAccess: true,
      auditLogs: true,
      customFields: true,
      automations: true,
      integrations: ["basic", "advanced", "enterprise"],
    },
  },
} as const

export type SubscriptionTier = keyof typeof SUBSCRIPTION_TIERS

export class TenantManager {
  private supabase = createServerSupabaseClient()

  async createTenant(data: {
    name: string
    domain?: string
    subscriptionTier?: SubscriptionTier
    ownerId: string
  }): Promise<{ success: boolean; tenant?: TenantRow; error?: string }> {
    try {
      const tier = data.subscriptionTier || "free"
      const tierConfig = SUBSCRIPTION_TIERS[tier]

      const tenantSettings: TenantSettings = {
        features: tierConfig.features,
        limits: {
          maxUsers: tierConfig.maxUsers,
          maxProjects: tierConfig.maxProjects,
          maxTasksPerProject: 1000,
          storageGB: tierConfig.storageGB,
          apiCallsPerMonth: tierConfig.apiCallsPerMonth,
        },
        branding: {},
        security: {
          enforceSSO: false,
          requireMFA: false,
          sessionTimeout: 24 * 60 * 60, // 24 hours
          passwordPolicy: {
            minLength: 8,
            requireUppercase: true,
            requireLowercase: true,
            requireNumbers: true,
            requireSpecialChars: true,
          },
        },
      }

      const { data: tenant, error } = await this.supabase
        .from("tenants")
        .insert({
          name: data.name,
          domain: data.domain,
          subscription_tier: tier,
          max_users: tierConfig.maxUsers,
          settings: tenantSettings,
        })
        .select()
        .single()

      if (error) {
        console.error("Tenant creation error:", error)
        return { success: false, error: "Failed to create tenant" }
      }

      // Update user to be tenant admin
      await this.supabase
        .from("users")
        .update({
          tenant_id: tenant.id,
          role: "admin",
        })
        .eq("id", data.ownerId)

      await auditLogger.log({
        tenantId: tenant.id,
        userId: data.ownerId,
        action: "tenant_created",
        resourceType: "tenant",
        resourceId: tenant.id,
        newValues: { name: data.name, tier },
      })

      return { success: true, tenant }
    } catch (error) {
      console.error("Tenant creation error:", error)
      return { success: false, error: "Internal server error" }
    }
  }

  async updateTenantSettings(
    tenantId: string,
    settings: Partial<TenantSettings>,
    updatedBy: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { data: currentTenant } = await this.supabase.from("tenants").select("settings").eq("id", tenantId).single()

      if (!currentTenant) {
        return { success: false, error: "Tenant not found" }
      }

      const updatedSettings = {
        ...currentTenant.settings,
        ...settings,
      }

      const { error } = await this.supabase.from("tenants").update({ settings: updatedSettings }).eq("id", tenantId)

      if (error) {
        console.error("Tenant settings update error:", error)
        return { success: false, error: "Failed to update settings" }
      }

      await auditLogger.log({
        tenantId,
        userId: updatedBy,
        action: "tenant_settings_updated",
        resourceType: "tenant",
        resourceId: tenantId,
        oldValues: currentTenant.settings,
        newValues: updatedSettings,
      })

      return { success: true }
    } catch (error) {
      console.error("Tenant settings update error:", error)
      return { success: false, error: "Internal server error" }
    }
  }

  async upgradeTenant(
    tenantId: string,
    newTier: SubscriptionTier,
    updatedBy: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const tierConfig = SUBSCRIPTION_TIERS[newTier]

      const { data: currentTenant } = await this.supabase
        .from("tenants")
        .select("subscription_tier, settings")
        .eq("id", tenantId)
        .single()

      if (!currentTenant) {
        return { success: false, error: "Tenant not found" }
      }

      const updatedSettings: TenantSettings = {
        ...currentTenant.settings,
        features: {
          ...currentTenant.settings.features,
          ...tierConfig.features,
        },
        limits: {
          ...currentTenant.settings.limits,
          maxUsers: tierConfig.maxUsers,
          maxProjects: tierConfig.maxProjects,
          storageGB: tierConfig.storageGB,
          apiCallsPerMonth: tierConfig.apiCallsPerMonth,
        },
      }

      const { error } = await this.supabase
        .from("tenants")
        .update({
          subscription_tier: newTier,
          max_users: tierConfig.maxUsers,
          settings: updatedSettings,
        })
        .eq("id", tenantId)

      if (error) {
        console.error("Tenant upgrade error:", error)
        return { success: false, error: "Failed to upgrade tenant" }
      }

      await auditLogger.log({
        tenantId,
        userId: updatedBy,
        action: "tenant_upgraded",
        resourceType: "tenant",
        resourceId: tenantId,
        oldValues: { tier: currentTenant.subscription_tier },
        newValues: { tier: newTier },
      })

      return { success: true }
    } catch (error) {
      console.error("Tenant upgrade error:", error)
      return { success: false, error: "Internal server error" }
    }
  }

  async checkFeatureAccess(tenantId: string, feature: keyof TenantSettings["features"]): Promise<boolean> {
    try {
      const { data: tenant } = await this.supabase.from("tenants").select("settings").eq("id", tenantId).single()

      if (!tenant) return false

      return tenant.settings?.features?.[feature] || false
    } catch (error) {
      console.error("Feature access check error:", error)
      return false
    }
  }

  async checkUsageLimit(
    tenantId: string,
    limitType: keyof TenantSettings["limits"],
    currentUsage: number,
  ): Promise<{ allowed: boolean; limit: number; usage: number }> {
    try {
      const { data: tenant } = await this.supabase.from("tenants").select("settings").eq("id", tenantId).single()

      if (!tenant) {
        return { allowed: false, limit: 0, usage: currentUsage }
      }

      const limit = tenant.settings?.limits?.[limitType] || 0
      const allowed = limit === -1 || currentUsage < limit // -1 means unlimited

      return { allowed, limit, usage: currentUsage }
    } catch (error) {
      console.error("Usage limit check error:", error)
      return { allowed: false, limit: 0, usage: currentUsage }
    }
  }
}

export const tenantManager = new TenantManager()
