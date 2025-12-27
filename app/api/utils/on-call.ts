import { db, dbOne } from "@/lib/db"
import type { OnCallSchedule, ScheduleMember, OnCallAssignment, User, Service } from "@/lib/types"

/**
 * Determine who is currently on-call for a service
 * Uses the schedule's rotation interval to calculate position
 */
export async function getCurrentOnCallEngineer(serviceId: number): Promise<OnCallAssignment | null> {
  // Get the active schedule for this service
  const schedule = await dbOne<OnCallSchedule>(
    "SELECT * FROM on_call_schedules WHERE service_id = $1 ORDER BY start_date DESC LIMIT 1",
    [serviceId],
  )

  if (!schedule) return null

  // Get all members in rotation order
  const members = await db<ScheduleMember & { user_id: number }>(
    `SELECT sm.* FROM schedule_members sm 
     WHERE sm.schedule_id = $1 
     ORDER BY sm.position_in_rotation ASC`,
    [schedule.id],
  )

  if (members.length === 0) return null

  // Calculate current position based on time since schedule start
  const scheduleStartTime = new Date(schedule.start_date).getTime()
  const now = Date.now()
  const elapsedMs = now - scheduleStartTime
  const elapsedHours = elapsedMs / (1000 * 60 * 60)
  const rotationCount = Math.floor(elapsedHours / schedule.rotation_interval_hours)
  const currentMemberIndex = rotationCount % members.length

  const currentMember = members[currentMemberIndex]

  // Fetch user and service details
  const user = await dbOne<User>("SELECT * FROM users WHERE id = $1", [currentMember.user_id])

  const service = await dbOne<Service>("SELECT * FROM services WHERE id = $1", [serviceId])

  if (!user || !service) return null

  const rotationStartTime = new Date(
    scheduleStartTime + rotationCount * schedule.rotation_interval_hours * 60 * 60 * 1000,
  )
  const rotationEndTime = new Date(rotationStartTime.getTime() + schedule.rotation_interval_hours * 60 * 60 * 1000)

  return {
    user_id: user.id,
    user_name: user.name,
    user_email: user.email,
    service_id: service.id,
    service_name: service.name,
    started_at: rotationStartTime.toISOString(),
    ends_at: rotationEndTime.toISOString(),
  }
}

/**
 * Get escalation target for an incident
 * Escalates to the manager of the service
 */
export async function getEscalationTarget(serviceId: number): Promise<User | null> {
  // For now, escalate to the first manager
  const manager = await dbOne<User>(
    `SELECT u.* FROM users u 
     WHERE u.role = 'manager' 
     ORDER BY u.created_at ASC 
     LIMIT 1`,
  )

  return manager || null
}
