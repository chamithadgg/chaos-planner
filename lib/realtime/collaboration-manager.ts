import { createServerSupabaseClient } from "@/lib/database/supabase"
import { enhancedAuditLogger } from "@/lib/security/enhanced-audit-logger"

export interface PresenceData {
  userId: string
  userName: string
  userEmail: string
  avatar?: string
  location: {
    type: "project" | "task" | "dashboard" | "calendar"
    id?: string
    name?: string
  }
  cursor?: {
    x: number
    y: number
  }
  status: "active" | "idle" | "away"
  lastSeen: Date
  sessionId: string
}

export interface CollaborationEvent {
  id: string
  type: "task_updated" | "project_updated" | "comment_added" | "user_joined" | "user_left" | "cursor_moved"
  tenantId: string
  userId: string
  resourceType: string
  resourceId: string
  data: any
  timestamp: Date
  sessionId: string
}

export interface RealtimeComment {
  id: string
  content: string
  authorId: string
  authorName: string
  resourceType: string
  resourceId: string
  parentId?: string
  mentions: string[]
  createdAt: Date
  updatedAt: Date
}

class CollaborationManager {
  private supabase = createServerSupabaseClient()
  private presenceMap = new Map<string, PresenceData>()
  private eventSubscribers = new Map<string, Set<(event: CollaborationEvent) => void>>()
  private presenceSubscribers = new Map<string, Set<(presence: PresenceData[]) => void>>()

  // Presence Management
  async updatePresence(tenantId: string, presence: PresenceData): Promise<void> {
    try {
      const key = `${tenantId}:${presence.userId}:${presence.sessionId}`
      this.presenceMap.set(key, {
        ...presence,
        lastSeen: new Date(),
      })

      // Store in database for persistence
      await this.supabase.from("user_presence").upsert({
        tenant_id: tenantId,
        user_id: presence.userId,
        session_id: presence.sessionId,
        user_name: presence.userName,
        user_email: presence.userEmail,
        avatar_url: presence.avatar,
        location: presence.location,
        cursor_position: presence.cursor,
        status: presence.status,
        last_seen: new Date().toISOString(),
      })

      // Notify subscribers
      this.notifyPresenceSubscribers(tenantId)
    } catch (error) {
      console.error("Failed to update presence:", error)
    }
  }

  async removePresence(tenantId: string, userId: string, sessionId: string): Promise<void> {
    try {
      const key = `${tenantId}:${userId}:${sessionId}`
      this.presenceMap.delete(key)

      // Remove from database
      await this.supabase
        .from("user_presence")
        .delete()
        .eq("tenant_id", tenantId)
        .eq("user_id", userId)
        .eq("session_id", sessionId)

      // Notify subscribers
      this.notifyPresenceSubscribers(tenantId)
    } catch (error) {
      console.error("Failed to remove presence:", error)
    }
  }

  getPresenceForTenant(tenantId: string): PresenceData[] {
    const presence: PresenceData[] = []
    for (const [key, data] of this.presenceMap.entries()) {
      if (key.startsWith(`${tenantId}:`)) {
        // Remove stale presence (older than 5 minutes)
        if (Date.now() - data.lastSeen.getTime() > 5 * 60 * 1000) {
          this.presenceMap.delete(key)
          continue
        }
        presence.push(data)
      }
    }
    return presence
  }

  subscribeToPresence(tenantId: string, callback: (presence: PresenceData[]) => void): () => void {
    if (!this.presenceSubscribers.has(tenantId)) {
      this.presenceSubscribers.set(tenantId, new Set())
    }
    this.presenceSubscribers.get(tenantId)!.add(callback)

    // Send initial presence data
    callback(this.getPresenceForTenant(tenantId))

    // Return unsubscribe function
    return () => {
      this.presenceSubscribers.get(tenantId)?.delete(callback)
    }
  }

  private notifyPresenceSubscribers(tenantId: string): void {
    const subscribers = this.presenceSubscribers.get(tenantId)
    if (subscribers) {
      const presence = this.getPresenceForTenant(tenantId)
      subscribers.forEach((callback) => callback(presence))
    }
  }

  // Real-time Events
  async broadcastEvent(event: Omit<CollaborationEvent, "id" | "timestamp">): Promise<void> {
    try {
      const fullEvent: CollaborationEvent = {
        ...event,
        id: crypto.randomUUID(),
        timestamp: new Date(),
      }

      // Store event in database
      await this.supabase.from("collaboration_events").insert({
        id: fullEvent.id,
        type: fullEvent.type,
        tenant_id: fullEvent.tenantId,
        user_id: fullEvent.userId,
        resource_type: fullEvent.resourceType,
        resource_id: fullEvent.resourceId,
        data: fullEvent.data,
        session_id: fullEvent.sessionId,
        created_at: fullEvent.timestamp.toISOString(),
      })

      // Notify subscribers
      this.notifyEventSubscribers(fullEvent.tenantId, fullEvent)

      // Log for audit
      await enhancedAuditLogger.log({
        tenantId: fullEvent.tenantId,
        userId: fullEvent.userId,
        action: `collaboration_${fullEvent.type}`,
        resourceType: fullEvent.resourceType,
        resourceId: fullEvent.resourceId,
        riskLevel: "low",
        complianceFrameworks: ["ISO27001"],
        newValues: fullEvent.data,
      })
    } catch (error) {
      console.error("Failed to broadcast event:", error)
    }
  }

  subscribeToEvents(tenantId: string, callback: (event: CollaborationEvent) => void): () => void {
    if (!this.eventSubscribers.has(tenantId)) {
      this.eventSubscribers.set(tenantId, new Set())
    }
    this.eventSubscribers.get(tenantId)!.add(callback)

    // Return unsubscribe function
    return () => {
      this.eventSubscribers.get(tenantId)?.delete(callback)
    }
  }

  private notifyEventSubscribers(tenantId: string, event: CollaborationEvent): void {
    const subscribers = this.eventSubscribers.get(tenantId)
    if (subscribers) {
      subscribers.forEach((callback) => callback(event))
    }
  }

  // Comments and Mentions
  async addComment(
    tenantId: string,
    userId: string,
    resourceType: string,
    resourceId: string,
    content: string,
    parentId?: string,
  ): Promise<RealtimeComment> {
    try {
      // Extract mentions from content
      const mentions = this.extractMentions(content)

      const comment: RealtimeComment = {
        id: crypto.randomUUID(),
        content,
        authorId: userId,
        authorName: "", // Will be filled from database
        resourceType,
        resourceId,
        parentId,
        mentions,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      // Get author info
      const { data: user } = await this.supabase.from("users").select("name").eq("id", userId).single()

      if (user) {
        comment.authorName = user.name
      }

      // Store comment
      await this.supabase.from("comments").insert({
        id: comment.id,
        content: comment.content,
        author_id: comment.authorId,
        resource_type: comment.resourceType,
        resource_id: comment.resourceId,
        parent_id: comment.parentId,
        mentions: comment.mentions,
        tenant_id: tenantId,
        created_at: comment.createdAt.toISOString(),
        updated_at: comment.updatedAt.toISOString(),
      })

      // Broadcast comment event
      await this.broadcastEvent({
        type: "comment_added",
        tenantId,
        userId,
        resourceType,
        resourceId,
        data: comment,
        sessionId: crypto.randomUUID(),
      })

      // Send notifications to mentioned users
      await this.sendMentionNotifications(tenantId, mentions, comment)

      return comment
    } catch (error) {
      console.error("Failed to add comment:", error)
      throw error
    }
  }

  private extractMentions(content: string): string[] {
    const mentionRegex = /@\[([^\]]+)\]$$([^)]+)$$/g
    const mentions: string[] = []
    let match

    while ((match = mentionRegex.exec(content)) !== null) {
      mentions.push(match[2]) // Extract user ID from mention
    }

    return mentions
  }

  private async sendMentionNotifications(
    tenantId: string,
    mentions: string[],
    comment: RealtimeComment,
  ): Promise<void> {
    try {
      for (const userId of mentions) {
        await this.supabase.from("notifications").insert({
          tenant_id: tenantId,
          user_id: userId,
          type: "mention",
          title: `You were mentioned by ${comment.authorName}`,
          message: comment.content.substring(0, 100),
          resource_type: comment.resourceType,
          resource_id: comment.resourceId,
          data: {
            commentId: comment.id,
            authorId: comment.authorId,
            authorName: comment.authorName,
          },
          is_read: false,
          created_at: new Date().toISOString(),
        })
      }
    } catch (error) {
      console.error("Failed to send mention notifications:", error)
    }
  }

  // Activity Feed
  async getActivityFeed(
    tenantId: string,
    filters?: {
      resourceType?: string
      resourceId?: string
      userId?: string
      limit?: number
      offset?: number
    },
  ): Promise<CollaborationEvent[]> {
    try {
      let query = this.supabase
        .from("collaboration_events")
        .select(`
          *,
          user:users(id, name, email, avatar_url)
        `)
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })

      if (filters?.resourceType) query = query.eq("resource_type", filters.resourceType)
      if (filters?.resourceId) query = query.eq("resource_id", filters.resourceId)
      if (filters?.userId) query = query.eq("user_id", filters.userId)

      const limit = filters?.limit || 50
      const offset = filters?.offset || 0
      query = query.range(offset, offset + limit - 1)

      const { data, error } = await query

      if (error) throw error

      return (data || []).map((event) => ({
        id: event.id,
        type: event.type,
        tenantId: event.tenant_id,
        userId: event.user_id,
        resourceType: event.resource_type,
        resourceId: event.resource_id,
        data: event.data,
        timestamp: new Date(event.created_at),
        sessionId: event.session_id,
      }))
    } catch (error) {
      console.error("Failed to get activity feed:", error)
      return []
    }
  }

  // Conflict Resolution
  async resolveConflict(
    tenantId: string,
    resourceType: string,
    resourceId: string,
    conflictingChanges: any[],
    resolution: "merge" | "overwrite" | "manual",
  ): Promise<{ success: boolean; resolvedData?: any; error?: string }> {
    try {
      let resolvedData: any

      switch (resolution) {
        case "merge":
          resolvedData = this.mergeChanges(conflictingChanges)
          break
        case "overwrite":
          resolvedData = conflictingChanges[conflictingChanges.length - 1] // Use latest change
          break
        case "manual":
          // Manual resolution requires user intervention
          return { success: false, error: "Manual resolution required" }
        default:
          return { success: false, error: "Invalid resolution strategy" }
      }

      // Apply resolved changes
      await this.broadcastEvent({
        type: "task_updated", // or appropriate type
        tenantId,
        userId: "system",
        resourceType,
        resourceId,
        data: { resolvedData, conflictResolution: resolution },
        sessionId: crypto.randomUUID(),
      })

      return { success: true, resolvedData }
    } catch (error) {
      console.error("Failed to resolve conflict:", error)
      return { success: false, error: "Conflict resolution failed" }
    }
  }

  private mergeChanges(changes: any[]): any {
    // Simple merge strategy - in production, this would be more sophisticated
    return changes.reduce((merged, change) => {
      return { ...merged, ...change }
    }, {})
  }
}

export const collaborationManager = new CollaborationManager()
