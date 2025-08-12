"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"

interface ProductivityScoreProps {
  score: number
  breakdown: {
    completionScore: number
    todayScore: number
    focusScore: number
    overdueScore: number
  }
}

export function ProductivityScore({ score, breakdown }: ProductivityScoreProps) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600"
    if (score >= 60) return "text-yellow-600"
    return "text-red-600"
  }

  const getScoreLabel = (score: number) => {
    if (score >= 80) return "Excellent"
    if (score >= 60) return "Good"
    if (score >= 40) return "Fair"
    return "Needs Improvement"
  }

  const getTrendIcon = (score: number) => {
    if (score >= 70) return <TrendingUp className="h-4 w-4 text-green-500" />
    if (score >= 50) return <Minus className="h-4 w-4 text-yellow-500" />
    return <TrendingDown className="h-4 w-4 text-red-500" />
  }

  return (
    <Card className="bg-gradient-to-br from-violet-50 to-blue-50 border-violet-200">
      <CardHeader>
        <CardTitle className="text-lg font-bold text-gray-800 flex items-center justify-between">
          Productivity Score
          {getTrendIcon(score)}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div className={`text-4xl font-black font-montserrat ${getScoreColor(score)}`}>{score}</div>
          <Badge variant="outline" className="mt-1">
            {getScoreLabel(score)}
          </Badge>
        </div>

        <Progress value={score} className="h-3" />

        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Task Completion</span>
            <span className="font-medium">{Math.round(breakdown.completionScore)}/40</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Today's Progress</span>
            <span className="font-medium">{Math.round(breakdown.todayScore)}/30</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Focus Time</span>
            <span className="font-medium">{Math.round(breakdown.focusScore)}/20</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Overdue Penalty</span>
            <span className="font-medium">{Math.round(breakdown.overdueScore)}/10</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
