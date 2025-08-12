import { type NextRequest, NextResponse } from "next/server"
import { verifyAuth } from "@/lib/middleware/auth"
import { collaborationManager } from "@/lib/realtime/collaboration-manager"

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth(request)
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: 401 })
    }

    const body = await request.json()
    const { location, cursor, status, sessionId } = body

    await collaborationManager.updatePresence(auth.user!.tenantId, {
      userId: auth.user!.userId,
      userName: "", // Will be fetched from database
      userEmail: auth.user!.email,
      location,
      cursor,
      status: status || "active",
      lastSeen: new Date(),
      sessionId: sessionId || crypto.randomUUID(),
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Presence update error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await verifyAuth(request)
    if (!auth.success) {
      return NextResponse.json({ error: auth.error }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get("sessionId")

    if (sessionId) {
      await collaborationManager.removePresence(auth.user!.tenantId, auth.user!.userId, sessionId)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Presence removal error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
