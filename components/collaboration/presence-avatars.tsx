"use client"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Users, Circle } from "lucide-react"
import type { PresenceData } from "@/lib/realtime/collaboration-manager"

interface PresenceAvatarsProps {
  presence: PresenceData[]
  maxVisible?: number
  showStatus?: boolean
  size?: "sm" | "md" | "lg"
}

export function PresenceAvatars({ presence, maxVisible = 5, showStatus = true, size = "md" }: PresenceAvatarsProps) {
  const activePresence = presence.filter((p) => p.status === "active")
  const visiblePresence = activePresence.slice(0, maxVisible)
  const remainingCount = Math.max(0, activePresence.length - maxVisible)

  const getAvatarSize = () => {
    switch (size) {
      case "sm":
        return "h-6 w-6"
      case "lg":
        return "h-10 w-10"
      default:
        return "h-8 w-8"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-500"
      case "idle":
        return "bg-yellow-500"
      case "away":
        return "bg-gray-500"
      default:
        return "bg-gray-500"
    }
  }

  if (activePresence.length === 0) {
    return null
  }

  return (
    <TooltipProvider>
      <div className="flex items-center gap-1">
        <div className="flex -space-x-2">
          {visiblePresence.map((user) => (
            <Tooltip key={`${user.userId}-${user.sessionId}`}>
              <TooltipTrigger asChild>
                <div className="relative">
                  <Avatar className={`${getAvatarSize()} border-2 border-white ring-1 ring-gray-200`}>
                    <AvatarImage src={user.avatar || "/placeholder.svg"} alt={user.userName} />
                    <AvatarFallback className="text-xs font-medium">
                      {user.userName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {showStatus && (
                    <Circle
                      className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 ${getStatusColor(user.status)} border-2 border-white rounded-full`}
                      fill="currentColor"
                    />
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="text-center">
                  <div className="font-medium">{user.userName}</div>
                  <div className="text-xs text-gray-500">{user.userEmail}</div>
                  {user.location && (
                    <div className="text-xs text-gray-500 mt-1">
                      Viewing: {user.location.name || user.location.type}
                    </div>
                  )}
                  <Badge variant="outline" className="mt-1 text-xs">
                    {user.status}
                  </Badge>
                </div>
              </TooltipContent>
            </Tooltip>
          ))}

          {remainingCount > 0 && (
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={`${getAvatarSize()} bg-gray-100 border-2 border-white ring-1 ring-gray-200 rounded-full flex items-center justify-center`}
                >
                  <span className="text-xs font-medium text-gray-600">+{remainingCount}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="text-center">
                  <div className="font-medium">{remainingCount} more online</div>
                  <div className="text-xs text-gray-500">
                    {activePresence
                      .slice(maxVisible)
                      .map((u) => u.userName)
                      .join(", ")}
                  </div>
                </div>
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        <div className="flex items-center gap-1 text-sm text-gray-500 ml-2">
          <Users className="h-4 w-4" />
          <span>{activePresence.length} online</span>
        </div>
      </div>
    </TooltipProvider>
  )
}
