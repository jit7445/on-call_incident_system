import { db, dbOne, dbRun } from "@/lib/db"
import type { Incident, User, Service } from "@/lib/types"
import { getCurrentOnCallEngineer } from "../utils/on-call"
import { sendNotification } from "../utils/notifications"
import { type NextRequest, NextResponse } from "next/server"

// GET /api/incidents - List all incidents with optional filtering
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const state = searchParams.get("state")
    const serviceId = searchParams.get("serviceId")

    let query = `
      SELECT i.*, 
             u.name as assigned_to_name,
             s.name as service_name
      FROM incidents i
      LEFT JOIN users u ON i.assigned_to = u.id
      LEFT JOIN services s ON i.service_id = s.id
    `

    const params: (string | number)[] = []
    const conditions: string[] = []

    if (state) {
      conditions.push(`i.state = $${params.length + 1}`)
      params.push(state)
    }

    if (serviceId) {
      conditions.push(`i.service_id = $${params.length + 1}`)
      params.push(Number.parseInt(serviceId))
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(" AND ")}`
    }

    query += ` ORDER BY i.triggered_at DESC`

    const incidents = await db(query, params)

    return NextResponse.json(incidents)
  } catch (error) {
    console.error("Error fetching incidents:", error)
    return NextResponse.json({ error: "Failed to fetch incidents" }, { status: 500 })
  }
}

// POST /api/incidents - Create a new incident
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { service_id, title, description, severity } = body

    if (!service_id || !title) {
      return NextResponse.json({ error: "Missing required fields: service_id, title" }, { status: 400 })
    }

    // Get the service
    const service = await dbOne<Service>("SELECT * FROM services WHERE id = $1", [service_id])

    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 })
    }

    // Get current on-call engineer
    const onCallEngineer = await getCurrentOnCallEngineer(service_id)

    if (!onCallEngineer) {
      return NextResponse.json({ error: "No on-call engineer available for this service" }, { status: 400 })
    }

    // Create the incident
    const result = await db<Incident>(
      `INSERT INTO incidents (service_id, title, description, severity, assigned_to, state)
       VALUES ($1, $2, $3, $4, $5, 'triggered')
       RETURNING *`,
      [service_id, title, description || null, severity || "medium", onCallEngineer.user_id],
    )

    const incident = result[0]

    // Log the incident event
    await dbRun(
      `INSERT INTO incident_events (incident_id, event_type, notes)
       VALUES ($1, 'triggered', $2)`,
      [incident.id, `Automatically assigned to ${onCallEngineer.user_name}`],
    )

    // Create escalation rule
    await dbRun(
      `INSERT INTO escalation_rules (incident_id, escalate_after_minutes)
       VALUES ($1, 15)`,
      [incident.id],
    )

    // Send notification
    await sendNotification({
      type: "incident_triggered",
      incident,
      service,
      assignedTo: {
        id: onCallEngineer.user_id,
        name: onCallEngineer.user_name,
        email: onCallEngineer.user_email,
      } as User,
    })

    return NextResponse.json(incident, { status: 201 })
  } catch (error) {
    console.error("Error creating incident:", error)
    return NextResponse.json({ error: "Failed to create incident" }, { status: 500 })
  }
}
