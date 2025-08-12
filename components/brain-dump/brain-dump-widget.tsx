"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { useTasks } from "@/lib/hooks/use-tasks"
import { Brain, Plus, Check, ArrowRight } from "lucide-react"

export function BrainDumpWidget() {
  const { brainDumpItems, addBrainDumpItem, processBrainDumpItem } = useTasks()
  const [newItem, setNewItem] = useState("")
  const [isAdding, setIsAdding] = useState(false)

  const unprocessedItems = brainDumpItems.filter((item) => !item.processed)

  const handleAdd = () => {
    if (newItem.trim()) {
      addBrainDumpItem(newItem.trim())
      setNewItem("")
      setIsAdding(false)
    }
  }

  const handleConvertToTask = (itemId: string) => {
    processBrainDumpItem(itemId, true)
  }

  const handleMarkProcessed = (itemId: string) => {
    processBrainDumpItem(itemId, false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-bold text-gray-800 flex items-center">
          <Brain className="h-5 w-5 mr-2 text-violet-500" />
          Brain Dump
          <Badge variant="outline" className="ml-2">
            {unprocessedItems.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add new item */}
        {isAdding ? (
          <div className="space-y-2">
            <Textarea
              placeholder="Dump your thoughts here..."
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              rows={3}
              autoFocus
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAdd} className="bg-violet-500 hover:bg-violet-600">
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
              <Button size="sm" variant="outline" onClick={() => setIsAdding(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="outline"
            onClick={() => setIsAdding(true)}
            className="w-full border-dashed border-gray-300 hover:bg-gray-50"
          >
            <Plus className="h-4 w-4 mr-2" />
            Quick capture your thoughts
          </Button>
        )}

        {/* Unprocessed items */}
        {unprocessedItems.length > 0 && (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {unprocessedItems.slice(0, 5).map((item) => (
              <div key={item.id} className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-800 mb-2">{item.content}</p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleConvertToTask(item.id)}
                    className="text-xs bg-white hover:bg-violet-50"
                  >
                    <ArrowRight className="h-3 w-3 mr-1" />
                    Make Task
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleMarkProcessed(item.id)}
                    className="text-xs bg-white hover:bg-green-50"
                  >
                    <Check className="h-3 w-3 mr-1" />
                    Done
                  </Button>
                </div>
              </div>
            ))}
            {unprocessedItems.length > 5 && (
              <p className="text-xs text-gray-500 text-center">+{unprocessedItems.length - 5} more items</p>
            )}
          </div>
        )}

        {unprocessedItems.length === 0 && !isAdding && (
          <div className="text-center py-4 text-gray-500">
            <Brain className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Your mind is clear!</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
