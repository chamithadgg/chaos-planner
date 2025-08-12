"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import type { Project } from "@/lib/types"
import { useProjects } from "@/lib/hooks/use-projects"
import { useTasks } from "@/lib/hooks/use-tasks"
import { useAuth } from "@/lib/hooks/use-auth"
import {
  MoreHorizontal,
  FolderOpen,
  Users,
  Calendar,
  CheckCircle2,
  Plus,
  Archive,
  Edit,
  Trash2,
  ChevronDown,
  ChevronRight,
} from "lucide-react"

interface ProjectCardProps {
  project: Project
  level?: number
  onEditProject?: (project: Project) => void
}

export function ProjectCard({ project, level = 0, onEditProject }: ProjectCardProps) {
  const { user } = useAuth()
  const { getSubprojects, deleteProject, archiveProject, canUserEdit } = useProjects()
  const { getTasksByProject } = useTasks()
  const [isExpanded, setIsExpanded] = useState(false)

  const subprojects = getSubprojects(project.id)
  const hasSubprojects = subprojects.length > 0
  const projectTasks = getTasksByProject(project.id)
  const completedTasks = projectTasks.filter((task) => task.status === "completed").length
  const totalTasks = projectTasks.length
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  const canEdit = user ? canUserEdit(project.id, user.id) : false

  return (
    <div className={level > 0 ? "ml-6 border-l-2 border-gray-200 pl-4" : ""}>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Expand/Collapse Button */}
              {hasSubprojects && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 hover:bg-gray-200"
                  onClick={() => setIsExpanded(!isExpanded)}
                >
                  {isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                </Button>
              )}

              {/* Project Color Indicator */}
              <div
                className="w-4 h-4 rounded-full border-2 border-white shadow-sm"
                style={{ backgroundColor: project.color }}
              />

              <div className="flex-1">
                <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <FolderOpen className="h-4 w-4" />
                  {project.name}
                </CardTitle>
                {project.description && (
                  <CardDescription className="mt-1 line-clamp-2">{project.description}</CardDescription>
                )}
              </div>
            </div>

            {/* Actions Menu */}
            {canEdit && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onEditProject?.(project)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Project
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Subproject
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => archiveProject(project.id)}>
                    <Archive className="h-4 w-4 mr-2" />
                    Archive
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => deleteProject(project.id)} className="text-red-600">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          {/* Project Stats */}
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <div className="text-lg font-bold text-gray-800">{totalTasks}</div>
              <div className="text-xs text-gray-500">Tasks</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-800">{project.members.length}</div>
              <div className="text-xs text-gray-500">Members</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-800">{completionRate}%</div>
              <div className="text-xs text-gray-500">Complete</div>
            </div>
          </div>

          {/* Progress Bar */}
          {totalTasks > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Progress</span>
                <span className="text-gray-800 font-medium">
                  {completedTasks}/{totalTasks} tasks
                </span>
              </div>
              <Progress value={completionRate} className="h-2" />
            </div>
          )}

          {/* Project Badges */}
          <div className="flex items-center gap-2 mt-4">
            <Badge variant="outline" className="text-xs">
              <Users className="h-3 w-3 mr-1" />
              {project.members.length} member{project.members.length !== 1 ? "s" : ""}
            </Badge>
            <Badge variant="outline" className="text-xs">
              <Calendar className="h-3 w-3 mr-1" />
              {new Date(project.createdAt).toLocaleDateString()}
            </Badge>
            {completionRate === 100 && totalTasks > 0 && (
              <Badge className="text-xs bg-green-100 text-green-700">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Complete
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Subprojects */}
      {isExpanded && hasSubprojects && (
        <div className="mt-4 space-y-4">
          {subprojects.map((subproject) => (
            <ProjectCard key={subproject.id} project={subproject} level={level + 1} onEditProject={onEditProject} />
          ))}
        </div>
      )}
    </div>
  )
}
