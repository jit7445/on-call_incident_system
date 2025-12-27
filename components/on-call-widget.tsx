"use client"

import { useState, useEffect } from "react"
import type { OnCallAssignment } from "@/lib/types"
import { Card } from "@/components/ui/card"

interface OnCallWidgetProps {
  serviceId: number
}

export function OnCallWidget({ serviceId }: OnCallWidgetProps) {
  const [onCall, setOnCall] = useState<OnCallAssignment | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchOnCall = async () => {
      try {
        const res = await fetch(`/api/on-call/current?serviceId=${serviceId}`)
        if (res.ok) {
          const data = await res.json()
          setOnCall(data)
        }
      } catch (error) {
        console.error("Failed to fetch on-call info:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchOnCall()
    const interval = setInterval(fetchOnCall, 30000) // Update every 30 seconds
    return () => clearInterval(interval)
  }, [serviceId])

  if (loading) {
    return <Card className="p-6 text-center text-muted-foreground">Loading...</Card>
  }

  if (!onCall) {
    return <Card className="p-6 text-center text-destructive">No on-call engineer available</Card>
  }

  return (
    <Card className="p-6 bg-primary/5 border-primary/20">
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-muted-foreground">Currently On-Call</h3>
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-primary animate-pulse"></div>
          <div className="flex-1">
            <p className="font-semibold text-lg">{onCall.user_name}</p>
            <p className="text-sm text-muted-foreground">{onCall.user_email}</p>
          </div>
        </div>
        <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t border-primary/20">
          <p>
            Shift: {new Date(onCall.started_at).toLocaleString()} → {new Date(onCall.ends_at).toLocaleString()}
          </p>
        </div>
      </div>
    </Card>
  )
}
