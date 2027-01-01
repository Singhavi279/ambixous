import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions, requestIsAdmin } from "@/lib/auth"
import { getAllCertificates, saveCertificate, toPublicCertificate, Certificate } from "@/lib/certificates"
import { ACF_DESIGNATION, ACF_END, ACF_START, acfIdPrefix, programOf, todayInIndia, validateCertificate } from "@/lib/certificate-rules"

export const dynamic = "force-dynamic"

// GET /api/certificates - List all certificates (admin only)
export async function GET(request: NextRequest) {
    if (!(await requestIsAdmin())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    try {
        const certificates = await getAllCertificates()
        const program = request.nextUrl.searchParams.get("program")
        const wanted = program ? certificates.filter((c) => programOf(c.id) === program) : certificates
        return NextResponse.json({ certificates: wanted.map(toPublicCertificate) })
    } catch (error) {
        console.error("Error listing certificates:", error)
        return NextResponse.json({ error: "Could not load certificates" }, { status: 500 })
    }
}

// POST /api/certificates - Create new certificate (admin only)
export async function POST(request: NextRequest) {
    if (!(await requestIsAdmin())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    let body: Record<string, unknown>
    try {
        body = await request.json()
    } catch {
        return NextResponse.json({ error: "Invalid request" }, { status: 400 })
    }

    const str = (v: unknown) => (typeof v === "string" ? v.trim() : "")
    const input = {
        id: str(body.id).toUpperCase(),
        candidateName: str(body.candidateName),
        designation: str(body.designation),
        domain: str(body.domain),
        tenureStart: str(body.tenureStart),
        tenureEnd: str(body.tenureEnd),
        issuedAt: str(body.issuedAt) || todayInIndia(),
    }
    const program = programOf(input.id)
    if (program === "acf") {
        input.designation = ACF_DESIGNATION
        input.tenureStart = ACF_START
        input.tenureEnd = ACF_END
    }
    // The MMYY in a new ACF ID must agree with its issue date.
    const invalid =
        validateCertificate(input, program) ??
        (program === "acf" && !input.id.startsWith(acfIdPrefix(input.issuedAt))
            ? "The ID's month doesn't match the issue date. Generate a new ID."
            : null)
    if (invalid) {
        return NextResponse.json({ error: invalid }, { status: 400 })
    }

    try {
        const session = await getServerSession(authOptions)
        const certificate: Certificate = {
            id: input.id,
            candidate_name: input.candidateName,
            designation: input.designation,
            domain: input.domain,
            tenure_start: input.tenureStart,
            tenure_end: input.tenureEnd,
            issued_at: input.issuedAt,
            created_by: session?.user?.email || "admin",
            created_at: new Date().toISOString(),
        }

        const result = await saveCertificate(certificate)
        if (!result.success) {
            const status = result.error === "Certificate ID already exists" ? 409 : 400
            return NextResponse.json({ error: result.error }, { status })
        }

        return NextResponse.json({ success: true, certificate: toPublicCertificate(certificate) })
    } catch (error) {
        console.error("Error creating certificate:", error)
        return NextResponse.json({ error: "Could not save the certificate. Please try again." }, { status: 500 })
    }
}
