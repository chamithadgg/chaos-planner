import type { NextRequest } from "next/server"
import { verifyAuth } from "@/lib/middleware/auth"
import { collaborationManager } from "@/lib/realtime/collaboration-manager"

export async function GET(request: NextRequest) {
  const auth = await verifyAuth(request)
  if (!auth.success) {
    return new Response("Unauthorized", { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const resourceType = searchParams.get("resourceType")
  const resourceId = searchParams.get("resourceId")

  // Set up Server-Sent Events
  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection event
      controller.enqueue(`data: ${JSON.stringify({ type: "connected", timestamp: new Date() })}\n\n`)

      // Subscribe to collaboration events
      const unsubscribeEvents = collaborationManager.subscribeToEvents(auth.user!.tenantId, (event) => {
        // Filter events based on resource if specified
        if (resourceType && event.resourceType !== resourceType) return
        if (resourceId && event.resourceId !== resourceId) return

        controller.enqueue(`data: ${JSON.stringify(event)}\n\n`)
      })

      // Subscribe to presence updates
      const unsubscribePresence = collaborationManager.subscribeToPresence(auth.user!.tenantId, (presence) => {
        controller.enqueue(
          `data: ${JSON.stringify({ type: "presence_update", data: presence, timestamp: new Date() })}\n\n`,
        )
      })

      // Cleanup on close
      request.signal.addEventListener("abort", () => {
        unsubscribeEvents()
        unsubscribePresence()
        controller.close()
      })
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Cache-Control",
    },
  })
}

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth(request)
    if (!auth.success) {
      return Response.json({ error: auth.error }, { status: 401 })
    }

    const body = await request.json()
    const { type, resourceType, resourceId, data } = body

    await collaborationManager.broadcastEvent({
      type,
      tenantId: auth.user!.tenantId,
      userId: auth.user!.userId,
      resourceType,
      resourceId,
      data,
      sessionId: crypto.randomUUID(),
    })

    return Response.json({ success: true })
  } catch (error) {
    console.error("Realtime event error:", error)
    return Response.json({ error: "Internal server error" }, { status: 500 })
  }
}
