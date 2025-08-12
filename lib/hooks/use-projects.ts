"use client"

import { useState, useEffect } from "react"
import type { Project, ProjectMember } from "../types"
import { storageManager } from "../storage"
import { useAuth } from "./use-auth"

export function useProjects() {
  const { user } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])

  useEffect(() => {
    if (user) {
      setProjects(storageManager.getProjects(user.id))
    }
  }, [user])

  const saveProjects = (newProjects: Project[]) => {
    if (user) {
      setProjects(newProjects)
      storageManager.saveProjects(user.id, newProjects)
    }
  }

  const createProject = (projectData: Partial<Project>): Project => {
    if (!user) throw new Error("User not authenticated")

    const newProject: Project = {
      id: crypto.randomUUID(),
      name: projectData.name || "",
      description: projectData.description,
      color: projectData.color || "#8b5cf6",
      userId: user.id,
      parentId: projectData.parentId,
      isArchived: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      members: [
        {
          userId: user.id,
          projectId: "",
          role: "owner",
          invitedAt: new Date(),
          joinedAt: new Date(),
        },
      ],
    }

    // Set the projectId for the member
    newProject.members[0].projectId = newProject.id

    const updatedProjects = [...projects, newProject]
    saveProjects(updatedProjects)
    return newProject
  }

  const updateProject = (projectId: string, updates: Partial<Project>) => {
    const updatedProjects = projects.map((project) =>
      project.id === projectId ? { ...project, ...updates, updatedAt: new Date() } : project,
    )
    saveProjects(updatedProjects)
  }

  const deleteProject = (projectId: string) => {
    // Also delete all child projects
    const updatedProjects = projects.filter((project) => project.id !== projectId && project.parentId !== projectId)
    saveProjects(updatedProjects)
  }

  const archiveProject = (projectId: string) => {
    updateProject(projectId, { isArchived: true })
  }

  const unarchiveProject = (projectId: string) => {
    updateProject(projectId, { isArchived: false })
  }

  const addProjectMember = (projectId: string, userId: string, role: ProjectMember["role"] = "member") => {
    const project = projects.find((p) => p.id === projectId)
    if (!project) return

    const existingMember = project.members.find((m) => m.userId === userId)
    if (existingMember) return

    const newMember: ProjectMember = {
      userId,
      projectId,
      role,
      invitedAt: new Date(),
      joinedAt: new Date(),
    }

    const updatedMembers = [...project.members, newMember]
    updateProject(projectId, { members: updatedMembers })
  }

  const updateProjectMember = (projectId: string, userId: string, role: ProjectMember["role"]) => {
    const project = projects.find((p) => p.id === projectId)
    if (!project) return

    const updatedMembers = project.members.map((member) => (member.userId === userId ? { ...member, role } : member))
    updateProject(projectId, { members: updatedMembers })
  }

  const removeProjectMember = (projectId: string, userId: string) => {
    const project = projects.find((p) => p.id === projectId)
    if (!project) return

    const updatedMembers = project.members.filter((member) => member.userId !== userId)
    updateProject(projectId, { members: updatedMembers })
  }

  // Helper functions
  const getRootProjects = () => {
    return projects.filter((project) => !project.parentId && !project.isArchived)
  }

  const getSubprojects = (parentId: string) => {
    return projects.filter((project) => project.parentId === parentId && !project.isArchived)
  }

  const getArchivedProjects = () => {
    return projects.filter((project) => project.isArchived)
  }

  const getProjectsByColor = (color: string) => {
    return projects.filter((project) => project.color === color && !project.isArchived)
  }

  const getUserRole = (projectId: string, userId: string): ProjectMember["role"] | null => {
    const project = projects.find((p) => p.id === projectId)
    if (!project) return null

    const member = project.members.find((m) => m.userId === userId)
    return member?.role || null
  }

  const canUserEdit = (projectId: string, userId: string): boolean => {
    const role = getUserRole(projectId, userId)
    return role === "owner" || role === "admin"
  }

  const canUserView = (projectId: string, userId: string): boolean => {
    const role = getUserRole(projectId, userId)
    return role !== null
  }

  return {
    projects,
    createProject,
    updateProject,
    deleteProject,
    archiveProject,
    unarchiveProject,
    addProjectMember,
    updateProjectMember,
    removeProjectMember,
    getRootProjects,
    getSubprojects,
    getArchivedProjects,
    getProjectsByColor,
    getUserRole,
    canUserEdit,
    canUserView,
  }
}
