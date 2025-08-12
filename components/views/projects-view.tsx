"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProjectCard } from "@/components/projects/project-card"
import { ProjectCreationDialog } from "@/components/projects/project-creation-dialog"
import { useProjects } from "@/lib/hooks/use-projects"
import { useTasks } from "@/lib/hooks/use-tasks"
import { Plus, Search, FolderOpen, Archive, Grid, List } from "lucide-react"
import type { Project } from "@/lib/types"

export function ProjectsView() {
  const { getRootProjects, getArchivedProjects, getProjectsByColor } = useProjects()
  const { tasks } = useTasks()
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [editingProject, setEditingProject] = useState<Project | null>(null)

  const rootProjects = getRootProjects()
  const archivedProjects = getArchivedProjects()

  const filteredProjects = rootProjects.filter(
    (project) =>
      project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (project.description && project.description.toLowerCase().includes(searchQuery.toLowerCase())),
  )

  const projectColors = Array.from(new Set(rootProjects.map((p) => p.color)))

  const getProjectStats = () => {
    const totalProjects = rootProjects.length
    const totalTasks = tasks.length
    const completedTasks = tasks.filter((task) => task.status === "completed").length
    const activeProjects = rootProjects.filter((project) => {
      const projectTasks = tasks.filter((task) => task.projectId === project.id)
      return projectTasks.some((task) => task.status !== "completed")
    }).length

    return { totalProjects, totalTasks, completedTasks, activeProjects }
  }

  const stats = getProjectStats()

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black font-montserrat text-gray-800">Projects</h1>
          <p className="text-gray-600 mt-1">Organize your work into manageable projects and track progress.</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={() => setShowCreateProject(true)} className="bg-violet-500 hover:bg-violet-600 text-white">
            <Plus className="h-4 w-4 mr-2" />
            New Project
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Total Projects</CardTitle>
            <FolderOpen className="h-4 w-4 text-violet-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{stats.totalProjects}</div>
            <p className="text-xs text-gray-500">{stats.activeProjects} active projects</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Total Tasks</CardTitle>
            <Grid className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{stats.totalTasks}</div>
            <p className="text-xs text-gray-500">Across all projects</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Completed Tasks</CardTitle>
            <Grid className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{stats.completedTasks}</div>
            <p className="text-xs text-gray-500">
              {stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0}% completion rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-600">Archived</CardTitle>
            <Archive className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{archivedProjects.length}</div>
            <p className="text-xs text-gray-500">Archived projects</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search projects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === "grid" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("grid")}
            className={viewMode === "grid" ? "bg-violet-500 hover:bg-violet-600" : ""}
          >
            <Grid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === "list" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("list")}
            className={viewMode === "list" ? "bg-violet-500 hover:bg-violet-600" : ""}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Color Filter */}
      {projectColors.length > 0 && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700">Filter by color:</span>
          <div className="flex gap-2">
            {projectColors.map((color) => {
              const projectsWithColor = getProjectsByColor(color)
              return (
                <Badge
                  key={color}
                  variant="outline"
                  className="cursor-pointer hover:bg-gray-50 flex items-center gap-2"
                >
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                  {projectsWithColor.length}
                </Badge>
              )
            })}
          </div>
        </div>
      )}

      {/* Projects Content */}
      <Tabs defaultValue="active" className="space-y-6">
        <TabsList>
          <TabsTrigger value="active">Active Projects</TabsTrigger>
          <TabsTrigger value="archived">Archived</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-6">
          {filteredProjects.length > 0 ? (
            <div className={viewMode === "grid" ? "grid grid-cols-1 lg:grid-cols-2 gap-6" : "space-y-4"}>
              {filteredProjects.map((project) => (
                <ProjectCard key={project.id} project={project} onEditProject={setEditingProject} />
              ))}
            </div>
          ) : (
            <Card className="text-center py-12">
              <CardContent>
                <FolderOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  {searchQuery ? "No projects found" : "No projects yet"}
                </h3>
                <p className="text-gray-600 mb-4">
                  {searchQuery
                    ? "Try adjusting your search terms"
                    : "Create your first project to organize your tasks and collaborate with your team."}
                </p>
                {!searchQuery && (
                  <Button
                    onClick={() => setShowCreateProject(true)}
                    className="bg-violet-500 hover:bg-violet-600 text-white"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Project
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="archived" className="space-y-6">
          {archivedProjects.length > 0 ? (
            <div className={viewMode === "grid" ? "grid grid-cols-1 lg:grid-cols-2 gap-6" : "space-y-4"}>
              {archivedProjects.map((project) => (
                <ProjectCard key={project.id} project={project} onEditProject={setEditingProject} />
              ))}
            </div>
          ) : (
            <Card className="text-center py-12">
              <CardContent>
                <Archive className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-800 mb-2">No archived projects</h3>
                <p className="text-gray-600">Archived projects will appear here.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <ProjectCreationDialog open={showCreateProject} onOpenChange={setShowCreateProject} />
    </div>
  )
}
