"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface ScheduleData {
  id: number
  service_id: number
  rotation_type: string
  rotation_interval_hours: number
  start_date: string
  service: { id: number; name: string }
  members: Array<{ id: number; name: string; email: string; position_in_rotation: number }>
}

export function ScheduleView() {
  const [schedules, setSchedules] = useState<ScheduleData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchSchedules = async () => {
      try {
        const res = await fetch("/api/schedule/list")
        if (res.ok) {
          const data = await res.json()
          setSchedules(data)
        }
      } catch (error) {
        console.error("Failed to fetch schedules:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchSchedules()
  }, [])

  if (loading) {
    return <Card className="p-6 text-center text-muted-foreground">Loading schedules...</Card>
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">On-Call Schedules</h2>
      {schedules.map((schedule) => (
        <Card key={schedule.id} className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">{schedule.service?.name}</h3>
              <Badge variant="outline">{schedule.rotation_type}</Badge>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Rotation: Every {schedule.rotation_interval_hours} hours</p>
              <div className="space-y-2">
                <p className="text-sm font-medium">Rotation Order:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {schedule.members.map((member, index) => (
                    <div key={member.id} className="flex items-center gap-2 p-2 bg-muted rounded">
                      <Badge className="bg-primary">{index + 1}</Badge>
                      <div>
                        <p className="text-sm font-medium">{member.name}</p>
                        <p className="text-xs text-muted-foreground">{member.email}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
