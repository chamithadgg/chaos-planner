"use client"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Activity, MessageSquare, Edit, UserPlus, UserMinus, Clock } from "lucide-react"
import type { CollaborationEvent } from "@/lib/realtime/collaboration-manager"

interface ActivityFeedProps {
  events: CollaborationEvent[]
  maxItems?: number
  showTimestamps?: boolean
}

export function ActivityFeed({ events, maxItems = 20, showTimestamps = true }: ActivityFeedProps) {
  const [displayEvents, setDisplayEvents] = useState<CollaborationEvent[]>([])

  useEffect(() => {
    setDisplayEvents(events.slice(0, maxItems))
  }, [events, maxItems])

  const getEventIcon = (type: string) => {
    switch (type) {
      case "comment_added":
        return <MessageSquare className="h-4 w-4 text-blue-500" />
      case "task_updated":
      case "project_updated":
        return <Edit className="h-4 w-4 text-green-500" />
      case "user_joined":
        return <UserPlus className="h-4 w-4 text-green-500" />
      case "user_left":
        return <UserMinus className="h-4 w-4 text-gray-500" />
      default:
        return <Activity className="h-4 w-4 text-gray-500" />
    }
  }

  const getEventDescription = (event: CollaborationEvent) => {
    switch (event.type) {
      case "comment_added":
        return "added a comment"
      case "task_updated":
        return "updated a task"
      case "project_updated":
        return "updated a project"
      case "user_joined":
        return "joined the workspace"
      case "user_left":
        return "left the workspace"
      default:
        return event.type.replace("_", " ")
    }
  }

  const formatTimestamp = (timestamp: Date) => {
    const now = new Date()
    const diff = now.getTime() - timestamp.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return "just now"
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return timestamp.toLocaleDateString()
  }

  if (displayEvents.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Activity Feed
          </CardTitle>
          <CardDescription>Recent collaboration activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No recent activity</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Activity Feed
        </CardTitle>
        <CardDescription>Recent collaboration activity ({displayEvents.length} events)</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-96">
          <div className="space-y-4">
            {displayEvents.map((event) => (
              <div key={event.id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex-shrink-0 mt-0.5">{getEventIcon(event.type)}</div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-xs">{event.data?.userName?.charAt(0) || "U"}</AvatarFallback>
                    </Avatar>
                    <span className="font-medium text-sm text-gray-900">{event.data?.userName || "Unknown User"}</span>
                    <span className="text-sm text-gray-600">{getEventDescription(event)}</span>
                  </div>

                  {event.data?.content && (
                    <div className="text-sm text-gray-700 bg-gray-100 rounded p-2 mt-2">
                      {event.data.content.length > 100
                        ? `${event.data.content.substring(0, 100)}...`
                        : event.data.content}
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className="text-xs">
                      {event.resourceType}
                    </Badge>
                    {showTimestamps && (
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Clock className="h-3 w-3" />
                        {formatTimestamp(event.timestamp)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
