import { dbOne, dbRun } from "@/lib/db"
import type { Incident, User, Service } from "@/lib/types"
import { sendNotification } from "../../utils/notifications"
import { type NextRequest, NextResponse } from "next/server"

// PATCH /api/incidents/:id - Update incident (acknowledge or resolve)
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = Number.parseInt(params.id)
    const body = await request.json()
    const { action, user_id } = body // action: 'acknowledge' | 'resolve'

    if (!action) {
      return NextResponse.json({ error: "Missing required field: action" }, { status: 400 })
    }

    // Get the incident
    const incident = await dbOne<Incident>("SELECT * FROM incidents WHERE id = $1", [id])

    if (!incident) {
      return NextResponse.json({ error: "Incident not found" }, { status: 404 })
    }

    const user = user_id ? await dbOne<User>("SELECT * FROM users WHERE id = $1", [user_id]) : null
    const service = await dbOne<Service>("SELECT * FROM services WHERE id = $1", [incident.service_id])

    if (action === "acknowledge") {
      if (incident.state !== "triggered") {
        return NextResponse.json({ error: "Can only acknowledge triggered incidents" }, { status: 400 })
      }

      const updated = await dbOne<Incident>(
        `UPDATE incidents 
         SET state = 'acknowledged', acknowledged_at = NOW(), updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id],
      )

      // Log event
      await dbRun(
        `INSERT INTO incident_events (incident_id, event_type, user_id, notes)
         VALUES ($1, 'acknowledged', $2, $3)`,
        [id, user_id || null, user ? `Acknowledged by ${user.name}` : "Acknowledged"],
      )

      // Send notification
      if (service) {
        await sendNotification({
          type: "incident_acknowledged",
          incident: updated!,
          service,
          triggeredBy: user || undefined,
        })
      }

      return NextResponse.json(updated)
    } else if (action === "resolve") {
      if (incident.state === "resolved") {
        return NextResponse.json({ error: "Incident is already resolved" }, { status: 400 })
      }

      const updated = await dbOne<Incident>(
        `UPDATE incidents 
         SET state = 'resolved', resolved_at = NOW(), updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id],
      )

      // Log event
      await dbRun(
        `INSERT INTO incident_events (incident_id, event_type, user_id, notes)
         VALUES ($1, 'resolved', $2, $3)`,
        [id, user_id || null, user ? `Resolved by ${user.name}` : "Resolved"],
      )

      // Send notification
      if (service) {
        await sendNotification({
          type: "incident_resolved",
          incident: updated!,
          service,
          triggeredBy: user || undefined,
        })
      }

      return NextResponse.json(updated)
    } else {
      return NextResponse.json({ error: 'Invalid action. Use "acknowledge" or "resolve"' }, { status: 400 })
    }
  } catch (error) {
    console.error("Error updating incident:", error)
    return NextResponse.json({ error: "Failed to update incident" }, { status: 500 })
  }
}
