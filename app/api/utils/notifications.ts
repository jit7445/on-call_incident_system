import type { User, Incident, Service } from "@/lib/types"

export interface NotificationPayload {
  type: "incident_triggered" | "incident_acknowledged" | "incident_resolved" | "escalation_alert"
  incident: Incident
  service: Service
  assignedTo?: User
  escalatedTo?: User
  triggeredBy?: User
}

/**
 * Send notifications (mock implementation)
 * In production, this would integrate with Slack, PagerDuty, email, etc.
 */
export async function sendNotification(payload: NotificationPayload): Promise<void> {
  const timestamp = new Date().toISOString()

  switch (payload.type) {
    case "incident_triggered":
      console.log(`[NOTIFICATION] ${timestamp} - INCIDENT TRIGGERED`)
      console.log(`  Service: ${payload.service.name}`)
      console.log(`  Title: ${payload.incident.title}`)
      console.log(`  Severity: ${payload.incident.severity}`)
      console.log(`  Assigned to: ${payload.assignedTo?.name || "Pending"}`)
      break

    case "incident_acknowledged":
      console.log(`[NOTIFICATION] ${timestamp} - INCIDENT ACKNOWLEDGED`)
      console.log(`  Service: ${payload.service.name}`)
      console.log(`  Incident: ${payload.incident.title}`)
      console.log(`  Acknowledged by: ${payload.triggeredBy?.name || "Unknown"}`)
      break

    case "incident_resolved":
      console.log(`[NOTIFICATION] ${timestamp} - INCIDENT RESOLVED`)
      console.log(`  Service: ${payload.service.name}`)
      console.log(`  Incident: ${payload.incident.title}`)
      console.log(`  Resolved by: ${payload.triggeredBy?.name || "Unknown"}`)
      break

    case "escalation_alert":
      console.log(`[NOTIFICATION] ${timestamp} - ESCALATION ALERT`)
      console.log(`  Service: ${payload.service.name}`)
      console.log(`  Incident: ${payload.incident.title}`)
      console.log(`  Escalated to: ${payload.escalatedTo?.name || "Unknown"}`)
      console.log(`  Reason: Not acknowledged within 15 minutes`)
      break
  }
}

/**
 * Simulate email notification
 */
export async function sendEmail(to: string, subject: string, body: string): Promise<void> {
  console.log(`[EMAIL] ${new Date().toISOString()} - To: ${to}`)
  console.log(`  Subject: ${subject}`)
  console.log(`  Body: ${body}`)
}
