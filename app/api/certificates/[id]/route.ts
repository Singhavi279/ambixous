import { NextRequest, NextResponse } from "next/server"
import { requestIsAdmin } from "@/lib/auth"
import {
    getCertificateById,
    setCertificateRevoked,
    toPublicCertificate,
    updateCertificate,
} from "@/lib/certificates"
import { ACF_DESIGNATION, ACF_END, ACF_START, isCertificateId, programOf, validateCertificate } from "@/lib/certificate-rules"

export const dynamic = "force-dynamic"

type Params = { params: Promise<{ id: string }> }

const notFound = () => NextResponse.json({ error: "Certificate not found" }, { status: 404 })

// GET /api/certificates/[id] - Fetch single certificate (public)
export async function GET(_request: NextRequest, { params }: Params) {
    const { id } = await params
    if (!isCertificateId(id)) return notFound()

    try {
        const certificate = await getCertificateById(id)
        if (!certificate) return notFound()
        return NextResponse.json({ certificate: toPublicCertificate(certificate) })
    } catch (error) {
        console.error("Error fetching certificate:", error)
        return NextResponse.json({ error: "Could not check this certificate right now" }, { status: 500 })
    }
}

// PATCH /api/certificates/[id] - Correct details, or revoke/restore (admin only)
//   { revoked: boolean }  or  { candidateName, designation, domain, tenureStart, tenureEnd, issuedAt }
export async function PATCH(request: NextRequest, { params }: Params) {
    if (!(await requestIsAdmin())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    const { id } = await params
    if (!isCertificateId(id)) return notFound()

    let body: Record<string, unknown>
    try {
        body = await request.json()
    } catch {
        return NextResponse.json({ error: "Invalid request" }, { status: 400 })
    }

    try {
        if (typeof body.revoked === "boolean") {
            if (!(await setCertificateRevoked(id, body.revoked))) return notFound()
        } else {
            const str = (v: unknown) => (typeof v === "string" ? v.trim() : "")
            const input = {
                id,
                candidateName: str(body.candidateName),
                designation: str(body.designation),
                domain: str(body.domain),
                tenureStart: str(body.tenureStart),
                tenureEnd: str(body.tenureEnd),
                issuedAt: str(body.issuedAt),
            }
            if (programOf(id) === "acf") {
                input.designation = ACF_DESIGNATION
                input.tenureStart = ACF_START
                input.tenureEnd = ACF_END
            }
            const invalid = validateCertificate(input)
            if (invalid) return NextResponse.json({ error: invalid }, { status: 400 })

            const updated = await updateCertificate(id, {
                candidate_name: input.candidateName,
                designation: input.designation,
                domain: input.domain,
                tenure_start: input.tenureStart,
                tenure_end: input.tenureEnd,
                issued_at: input.issuedAt,
            })
            if (!updated) return notFound()
        }

        const certificate = await getCertificateById(id)
        return NextResponse.json({ success: true, certificate: certificate && toPublicCertificate(certificate) })
    } catch (error) {
        console.error("Error updating certificate:", error)
        return NextResponse.json({ error: "Could not update the certificate. Please try again." }, { status: 500 })
    }
}
