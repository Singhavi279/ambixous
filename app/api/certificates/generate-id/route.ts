import { NextResponse } from "next/server"
import { requestIsAdmin } from "@/lib/auth"
import { generateCertificateId } from "@/lib/certificates"

export const dynamic = "force-dynamic"

// GET /api/certificates/generate-id - Generate an unused certificate ID (admin only)
export async function GET() {
    if (!(await requestIsAdmin())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    try {
        return NextResponse.json({ id: await generateCertificateId() })
    } catch (error) {
        console.error("Error generating certificate ID:", error)
        return NextResponse.json({ error: "Could not generate an ID" }, { status: 500 })
    }
}
