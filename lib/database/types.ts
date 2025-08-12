export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          name: string
          password_hash: string
          avatar_url: string | null
          tenant_id: string
          role: "super_admin" | "admin" | "user"
          created_at: string
          updated_at: string
          last_login: string | null
          is_active: boolean
        }
        Insert: {
          id?: string
          email: string
          name: string
          password_hash: string
          avatar_url?: string | null
          tenant_id: string
          role?: "super_admin" | "admin" | "user"
          created_at?: string
          updated_at?: string
          last_login?: string | null
          is_active?: boolean
        }
        Update: {
          id?: string
          email?: string
          name?: string
          password_hash?: string
          avatar_url?: string | null
          tenant_id?: string
          role?: "super_admin" | "admin" | "user"
          created_at?: string
          updated_at?: string
          last_login?: string | null
          is_active?: boolean
        }
      }
      tenants: {
        Row: {
          id: string
          name: string
          domain: string | null
          settings: any
          subscription_tier: "free" | "pro" | "enterprise"
          max_users: number
          created_at: string
          updated_at: string
          is_active: boolean
        }
        Insert: {
          id?: string
          name: string
          domain?: string | null
          settings?: any
          subscription_tier?: "free" | "pro" | "enterprise"
          max_users?: number
          created_at?: string
          updated_at?: string
          is_active?: boolean
        }
        Update: {
          id?: string
          name?: string
          domain?: string | null
          settings?: any
          subscription_tier?: "free" | "pro" | "enterprise"
          max_users?: number
          created_at?: string
          updated_at?: string
          is_active?: boolean
        }
      }
      projects: {
        Row: {
          id: string
          name: string
          description: string | null
          color: string
          tenant_id: string
          owner_id: string
          parent_id: string | null
          is_archived: boolean
          settings: any
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          color?: string
          tenant_id: string
          owner_id: string
          parent_id?: string | null
          is_archived?: boolean
          settings?: any
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          color?: string
          tenant_id?: string
          owner_id?: string
          parent_id?: string | null
          is_archived?: boolean
          settings?: any
          created_at?: string
          updated_at?: string
        }
      }
      tasks: {
        Row: {
          id: string
          title: string
          description: string | null
          project_id: string | null
          parent_id: string | null
          tenant_id: string
          creator_id: string
          assignee_id: string | null
          status: "todo" | "in-progress" | "completed" | "cancelled"
          priority: "low" | "medium" | "high" | "urgent"
          eisenhower_quadrant: string
          tags: string[]
          due_date: string | null
          scheduled_date: string | null
          estimated_minutes: number | null
          actual_minutes: number | null
          pomodoro_sessions: number
          is_recurring: boolean
          recurring_pattern: any | null
          created_at: string
          updated_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          project_id?: string | null
          parent_id?: string | null
          tenant_id: string
          creator_id: string
          assignee_id?: string | null
          status?: "todo" | "in-progress" | "completed" | "cancelled"
          priority?: "low" | "medium" | "high" | "urgent"
          eisenhower_quadrant?: string
          tags?: string[]
          due_date?: string | null
          scheduled_date?: string | null
          estimated_minutes?: number | null
          actual_minutes?: number | null
          pomodoro_sessions?: number
          is_recurring?: boolean
          recurring_pattern?: any | null
          created_at?: string
          updated_at?: string
          completed_at?: string | null
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          project_id?: string | null
          parent_id?: string | null
          tenant_id?: string
          creator_id?: string
          assignee_id?: string | null
          status?: "todo" | "in-progress" | "completed" | "cancelled"
          priority?: "low" | "medium" | "high" | "urgent"
          eisenhower_quadrant?: string
          tags?: string[]
          due_date?: string | null
          scheduled_date?: string | null
          estimated_minutes?: number | null
          actual_minutes?: number | null
          pomodoro_sessions?: number
          is_recurring?: boolean
          recurring_pattern?: any | null
          created_at?: string
          updated_at?: string
          completed_at?: string | null
        }
      }
      audit_logs: {
        Row: {
          id: string
          tenant_id: string
          user_id: string
          action: string
          resource_type: string
          resource_id: string
          old_values: any | null
          new_values: any | null
          ip_address: string | null
          user_agent: string | null
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          user_id: string
          action: string
          resource_type: string
          resource_id: string
          old_values?: any | null
          new_values?: any | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          user_id?: string
          action?: string
          resource_type?: string
          resource_id?: string
          old_values?: any | null
          new_values?: any | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string
        }
      }
    }
  }
}
