"use client"

import { useState, useEffect } from "react"
import type { Incident } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface IncidentWithDetails extends Incident {
  assigned_to_name?: string
  service_name?: string
}

export function IncidentList() {
  const [incidents, setIncidents] = useState<IncidentWithDetails[]>([])
  const [filter, setFilter] = useState<"all" | "triggered" | "acknowledged">("all")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchIncidents = async () => {
      try {
        const query = filter === "all" ? "" : `?state=${filter}`
        const res = await fetch(`/api/incidents${query}`)
        if (res.ok) {
          const data = await res.json()
          setIncidents(data)
        }
      } catch (error) {
        console.error("Failed to fetch incidents:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchIncidents()
    const interval = setInterval(fetchIncidents, 5000) // Refresh every 5 seconds
    return () => clearInterval(interval)
  }, [filter])

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-destructive text-destructive-foreground"
      case "high":
        return "bg-accent text-accent-foreground"
      case "medium":
        return "bg-secondary text-secondary-foreground"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  const getStatusBadge = (state: string) => {
    switch (state) {
      case "triggered":
        return <span className="status-triggered px-2 py-1 rounded text-sm font-medium">Triggered</span>
      case "acknowledged":
        return <span className="status-acknowledged px-2 py-1 rounded text-sm font-medium">Acknowledged</span>
      case "resolved":
        return <span className="status-resolved px-2 py-1 rounded text-sm font-medium">Resolved</span>
      default:
        return <Badge>{state}</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <Button variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>
          All Incidents
        </Button>
        <Button variant={filter === "triggered" ? "default" : "outline"} onClick={() => setFilter("triggered")}>
          Triggered
        </Button>
        <Button variant={filter === "acknowledged" ? "default" : "outline"} onClick={() => setFilter("acknowledged")}>
          Acknowledged
        </Button>
      </div>

      <div className="space-y-4">
        {loading ? (
          <Card className="p-8 text-center text-muted-foreground">Loading incidents...</Card>
        ) : incidents.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">No incidents found</Card>
        ) : (
          incidents.map((incident) => (
            <IncidentCard
              key={incident.id}
              incident={incident}
              onStatusChange={() => {
                // Trigger refresh
                setFilter(filter)
              }}
            />
          ))
        )}
      </div>
    </div>
  )
}

function IncidentCard({ incident, onStatusChange }: { incident: IncidentWithDetails; onStatusChange: () => void }) {
  const [updating, setUpdating] = useState(false)

  const handleAcknowledge = async () => {
    setUpdating(true)
    try {
      const res = await fetch(`/api/incidents/${incident.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "acknowledge", user_id: 1 }),
      })
      if (res.ok) {
        onStatusChange()
      }
    } finally {
      setUpdating(false)
    }
  }

  const handleResolve = async () => {
    setUpdating(true)
    try {
      const res = await fetch(`/api/incidents/${incident.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resolve", user_id: 1 }),
      })
      if (res.ok) {
        onStatusChange()
      }
    } finally {
      setUpdating(false)
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-destructive text-destructive-foreground"
      case "high":
        return "bg-accent text-accent-foreground"
      case "medium":
        return "bg-secondary text-secondary-foreground"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  return (
    <Card className="p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-3">
            <h3 className="font-semibold text-lg">{incident.title}</h3>
            <Badge className={getSeverityColor(incident.severity)}>{incident.severity}</Badge>
          </div>
          {incident.description && <p className="text-sm text-muted-foreground">{incident.description}</p>}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>
              Service: <span className="font-medium text-foreground">{incident.service_name}</span>
            </span>
            <span>
              Assigned: <span className="font-medium text-foreground">{incident.assigned_to_name || "Unassigned"}</span>
            </span>
            <span>
              Triggered: <span className="font-mono text-xs">{new Date(incident.triggered_at).toLocaleString()}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 items-end">
          <span className="text-sm font-medium">
            {incident.state === "triggered" && <span className="status-triggered px-2 py-1 rounded">Triggered</span>}
            {incident.state === "acknowledged" && (
              <span className="status-acknowledged px-2 py-1 rounded">Acknowledged</span>
            )}
            {incident.state === "resolved" && <span className="status-resolved px-2 py-1 rounded">Resolved</span>}
          </span>
          <div className="flex gap-2">
            {incident.state === "triggered" && (
              <Button size="sm" variant="outline" onClick={handleAcknowledge} disabled={updating}>
                Acknowledge
              </Button>
            )}
            {incident.state !== "resolved" && (
              <Button size="sm" onClick={handleResolve} disabled={updating}>
                Resolve
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}
