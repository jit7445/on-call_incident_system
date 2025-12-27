import { db, dbOne } from "@/lib/db"
import type { OnCallSchedule, Service, ScheduleMember } from "@/lib/types"
import { type NextRequest, NextResponse } from "next/server"

// GET /api/schedule/list - List all on-call schedules with members
export async function GET(request: NextRequest) {
  try {
    const schedules = await db<OnCallSchedule>(`SELECT * FROM on_call_schedules ORDER BY created_at DESC`)

    const result = await Promise.all(
      schedules.map(async (schedule) => {
        const service = await dbOne<Service>("SELECT * FROM services WHERE id = $1", [schedule.service_id])

        const members = await db<ScheduleMember>(
          `SELECT sm.*, u.name, u.email 
           FROM schedule_members sm
           JOIN users u ON sm.user_id = u.id
           WHERE sm.schedule_id = $1
           ORDER BY sm.position_in_rotation ASC`,
          [schedule.id],
        )

        return {
          ...schedule,
          service: service || null,
          members: members || [],
        }
      }),
    )

    return NextResponse.json(result)
  } catch (error) {
    console.error("Error fetching schedules:", error)
    return NextResponse.json({ error: "Failed to fetch schedules" }, { status: 500 })
  }
}
