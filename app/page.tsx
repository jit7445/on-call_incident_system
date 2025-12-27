"use client"

import { useState } from "react"
import { IncidentList } from "@/components/incident-list"
import { OnCallWidget } from "@/components/on-call-widget"
import { CreateIncident } from "@/components/create-incident"

const DEMO_SERVICE_ID = 1 // Using service ID 1 for demo

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0)

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-foreground">On-Call Incident Management</h1>
          <p className="text-muted-foreground mt-2">Real-time incident tracking and engineer assignment</p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <OnCallWidget serviceId={DEMO_SERVICE_ID} />
            <CreateIncident serviceId={DEMO_SERVICE_ID} onIncidentCreated={() => setRefreshKey((k) => k + 1)} />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2">
            <IncidentList key={refreshKey} />
          </div>
        </div>
      </main>
    </div>
  )
}
