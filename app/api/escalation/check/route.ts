import { db, dbOne, dbRun } from "@/lib/db"
import type { Incident, EscalationRule, Service } from "@/lib/types"
import { getEscalationTarget } from "../../utils/on-call"
import { sendNotification, sendEmail } from "../../utils/notifications"
import { type NextRequest, NextResponse } from "next/server"

/**
 * Background job to check for incidents that need escalation
 * This should be called periodically (e.g., every 5 minutes)
 * In production, use Vercel Cron or a dedicated job service
 */
export async function GET(request: NextRequest) {
  // Simple auth check - in production, use proper token validation
  const authHeader = request.headers.get("authorization")
  const expectedToken = process.env.ESCALATION_JOB_TOKEN || "secret-escalation-token"

  if (authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Find all unresolved incidents with escalation rules
    const escalationRules = await db<
      EscalationRule & {
        incident_id: number
        incident_state: string
        triggered_at: string
      }
    >(
      `SELECT er.*, i.state as incident_state, i.triggered_at
       FROM escalation_rules er
       JOIN incidents i ON er.incident_id = i.id
       WHERE i.state != 'resolved' 
       AND er.escalation_triggered_at IS NULL`,
    )

    let escalated = 0

    for (const rule of escalationRules) {
      const incident = await dbOne<Incident>("SELECT * FROM incidents WHERE id = $1", [rule.incident_id])

      if (!incident) continue

      // Check if incident needs escalation
      const triggeredTime = new Date(incident.triggered_at).getTime()
      const now = Date.now()
      const minutesElapsed = (now - triggeredTime) / (1000 * 60)

      if (minutesElapsed >= rule.escalate_after_minutes && rule.incident_state === "triggered") {
        // Get escalation target
        const escalationTarget = await getEscalationTarget(incident.service_id)

        if (escalationTarget) {
          // Update escalation rule
          await dbRun(
            `UPDATE escalation_rules 
             SET escalation_triggered_at = NOW(), escalated_to = $1
             WHERE id = $2`,
            [escalationTarget.id, rule.id],
          )

          // Log event
          await dbRun(
            `INSERT INTO incident_events (incident_id, event_type, user_id, notes)
             VALUES ($1, 'escalated', $2, $3)`,
            [
              incident.id,
              escalationTarget.id,
              `Escalated to ${escalationTarget.name} (not acknowledged within ${rule.escalate_after_minutes} minutes)`,
            ],
          )

          // Get service details
          const service = await dbOne<Service>("SELECT * FROM services WHERE id = $1", [incident.service_id])

          // Send notifications
          if (service) {
            await sendNotification({
              type: "escalation_alert",
              incident,
              service,
              escalatedTo: escalationTarget,
            })

            await sendEmail(
              escalationTarget.email,
              `ESCALATION: ${incident.title} - ${service.name}`,
              `Incident has not been acknowledged within ${rule.escalate_after_minutes} minutes.\n\nIncident: ${incident.title}\nService: ${service.name}\nSeverity: ${incident.severity}`,
            )
          }

          escalated++
        }
      }
    }

    return NextResponse.json({
      success: true,
      escalated,
      checkedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Error in escalation job:", error)
    return NextResponse.json({ error: "Failed to process escalations" }, { status: 500 })
  }
}
