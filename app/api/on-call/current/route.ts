import { type NextRequest, NextResponse } from "next/server"
import { getCurrentOnCallEngineer } from "../../utils/on-call"

// GET /api/on-call/current?serviceId=X - Get current on-call engineer
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const serviceId = searchParams.get("serviceId")

    if (!serviceId) {
      return NextResponse.json({ error: "Missing required parameter: serviceId" }, { status: 400 })
    }

    const onCallEngineer = await getCurrentOnCallEngineer(Number.parseInt(serviceId))

    if (!onCallEngineer) {
      return NextResponse.json({ error: "No on-call engineer available for this service" }, { status: 404 })
    }

    return NextResponse.json(onCallEngineer)
  } catch (error) {
    console.error("Error fetching on-call engineer:", error)
    return NextResponse.json({ error: "Failed to fetch on-call engineer" }, { status: 500 })
  }
}
