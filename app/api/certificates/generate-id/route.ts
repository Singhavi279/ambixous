import { NextRequest, NextResponse } from "next/server"
import { requestIsAdmin } from "@/lib/auth"
import { todayInIndia } from "@/lib/certificate-rules"
import { generateAcfId, generateCertificateId } from "@/lib/certificates"

export const dynamic = "force-dynamic"

// GET /api/certificates/generate-id - Generate an unused certificate ID (admin only)
export async function GET(request: NextRequest) {
    if (!(await requestIsAdmin())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    try {
        const params = request.nextUrl.searchParams
        const issued = params.get("issued") ?? ""
        const id =
            params.get("program") === "acf"
                ? await generateAcfId(/^\d{4}-\d{2}-\d{2}$/.test(issued) ? issued : todayInIndia())
                : await generateCertificateId()
        return NextResponse.json({ id })
    } catch (error) {
        console.error("Error generating certificate ID:", error)
        return NextResponse.json({ error: "Could not generate an ID" }, { status: 500 })
    }
}
