"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface EscalationStatus {
  success: boolean
  escalated: number
  checkedAt: string
}

export function EscalationStatus() {
  const [status, setStatus] = useState<EscalationStatus | null>(null)
  const [lastCheck, setLastCheck] = useState<string>("")
  const [isRunning, setIsRunning] = useState(false)

  const runEscalationCheck = async () => {
    setIsRunning(true)
    try {
      const token = process.env.NEXT_PUBLIC_ESCALATION_JOB_TOKEN || "secret-escalation-token"
      const res = await fetch("/api/escalation/check", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setStatus(data)
        setLastCheck(new Date().toLocaleTimeString())
      }
    } finally {
      setIsRunning(false)
    }
  }

  useEffect(() => {
    // Auto-check every 5 minutes
    runEscalationCheck()
    const interval = setInterval(runEscalationCheck, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <Card className="p-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Escalation Monitor</h3>
          <Badge variant={isRunning ? "outline" : "default"}>{isRunning ? "Checking..." : "Active"}</Badge>
        </div>
        {status && (
          <>
            <p className="text-sm text-muted-foreground">
              Escalations triggered: <span className="font-medium text-foreground">{status.escalated}</span>
            </p>
            <p className="text-xs text-muted-foreground">Last check: {lastCheck}</p>
          </>
        )}
      </div>
    </Card>
  )
}
