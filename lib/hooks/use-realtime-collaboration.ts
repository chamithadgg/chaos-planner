"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import type { CollaborationEvent, PresenceData } from "@/lib/realtime/collaboration-manager"

interface UseRealtimeCollaborationOptions {
  resourceType?: string
  resourceId?: string
  enabled?: boolean
}

export function useRealtimeCollaboration(options: UseRealtimeCollaborationOptions = {}) {
  const [events, setEvents] = useState<CollaborationEvent[]>([])
  const [presence, setPresence] = useState<PresenceData[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const eventSourceRef = useRef<EventSource | null>(null)
  const sessionIdRef = useRef<string>(crypto.randomUUID())

  const connect = useCallback(() => {
    if (!options.enabled) return

    try {
      const params = new URLSearchParams()
      if (options.resourceType) params.append("resourceType", options.resourceType)
      if (options.resourceId) params.append("resourceId", options.resourceId)

      const eventSource = new EventSource(`/api/realtime/events?${params}`)
      eventSourceRef.current = eventSource

      eventSource.onopen = () => {
        setIsConnected(true)
        setError(null)
      }

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)

          if (data.type === "connected") {
            console.log("Connected to realtime collaboration")
          } else if (data.type === "presence_update") {
            setPresence(data.data)
          } else {
            // Regular collaboration event
            setEvents((prev) => [data, ...prev.slice(0, 99)]) // Keep last 100 events
          }
        } catch (err) {
          console.error("Failed to parse realtime event:", err)
        }
      }

      eventSource.onerror = () => {
        setIsConnected(false)
        setError("Connection lost. Attempting to reconnect...")

        // Attempt to reconnect after 3 seconds
        setTimeout(() => {
          if (eventSourceRef.current?.readyState === EventSource.CLOSED) {
            connect()
          }
        }, 3000)
      }
    } catch (err) {
      setError("Failed to establish realtime connection")
      console.error("Realtime connection error:", err)
    }
  }, [options.enabled, options.resourceType, options.resourceId])

  const disconnect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }
    setIsConnected(false)
  }, [])

  const broadcastEvent = useCallback(
    async (type: string, data: any) => {
      try {
        await fetch("/api/realtime/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type,
            resourceType: options.resourceType,
            resourceId: options.resourceId,
            data,
          }),
        })
      } catch (err) {
        console.error("Failed to broadcast event:", err)
      }
    },
    [options.resourceType, options.resourceId],
  )

  const updatePresence = useCallback(async (location: any, cursor?: { x: number; y: number }, status = "active") => {
    try {
      await fetch("/api/realtime/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location,
          cursor,
          status,
          sessionId: sessionIdRef.current,
        }),
      })
    } catch (err) {
      console.error("Failed to update presence:", err)
    }
  }, [])

  const removePresence = useCallback(async () => {
    try {
      await fetch(`/api/realtime/presence?sessionId=${sessionIdRef.current}`, {
        method: "DELETE",
      })
    } catch (err) {
      console.error("Failed to remove presence:", err)
    }
  }, [])

  useEffect(() => {
    if (options.enabled) {
      connect()
    }

    return () => {
      disconnect()
      removePresence()
    }
  }, [connect, disconnect, removePresence, options.enabled])

  // Update presence when location changes
  useEffect(() => {
    if (options.enabled && options.resourceType && options.resourceId) {
      updatePresence({
        type: options.resourceType,
        id: options.resourceId,
      })
    }
  }, [options.resourceType, options.resourceId, options.enabled, updatePresence])

  return {
    events,
    presence,
    isConnected,
    error,
    broadcastEvent,
    updatePresence,
    removePresence,
  }
}
