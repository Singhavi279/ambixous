import { getDb } from "@/lib/db"
import { acfIdPrefix } from "@/lib/certificate-rules"

export interface Certificate {
    id: string
    candidate_name: string
    designation: string
    domain: string
    tenure_start: string
    tenure_end: string
    issued_at: string
    created_by: string
    created_at?: string
    revoked_at?: string | null
}

function rowToCertificate(row: Record<string, unknown>): Certificate {
    return {
        id: String(row.id),
        candidate_name: String(row.candidate_name),
        designation: String(row.designation),
        domain: String(row.domain),
        tenure_start: String(row.tenure_start ?? ""),
        tenure_end: String(row.tenure_end ?? ""),
        issued_at: String(row.issued_at),
        created_by: String(row.created_by),
        created_at: String(row.created_at),
        revoked_at: row.revoked_at == null ? null : String(row.revoked_at),
    }
}

/** The fields the admin and public pages use (camelCase, no creator email). */
export function toPublicCertificate(c: Certificate) {
    return {
        id: c.id,
        candidateName: c.candidate_name,
        designation: c.designation,
        domain: c.domain,
        tenureStart: c.tenure_start,
        tenureEnd: c.tenure_end,
        issuedAt: c.issued_at,
        revokedAt: c.revoked_at ?? null,
    }
}

export async function getAllCertificates(): Promise<Certificate[]> {
    const db = await getDb()
    const result = await db.execute("SELECT * FROM certificates ORDER BY created_at DESC")
    return result.rows.map((r) => rowToCertificate(r as unknown as Record<string, unknown>))
}

export async function getCertificateById(id: string): Promise<Certificate | null> {
    const db = await getDb()
    const result = await db.execute({ sql: "SELECT * FROM certificates WHERE id = ?", args: [id] })
    return result.rows[0] ? rowToCertificate(result.rows[0] as unknown as Record<string, unknown>) : null
}

export async function saveCertificate(certificate: Certificate): Promise<{ success: boolean; error?: string }> {
    const db = await getDb()
    const result = await db.execute({
        sql: `INSERT OR IGNORE INTO certificates
            (id, candidate_name, designation, domain, tenure_start, tenure_end, issued_at, created_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
            certificate.id,
            certificate.candidate_name,
            certificate.designation,
            certificate.domain,
            certificate.tenure_start,
            certificate.tenure_end,
            certificate.issued_at,
            certificate.created_by,
            certificate.created_at || new Date().toISOString(),
        ],
    })
    if (result.rowsAffected === 0) {
        return { success: false, error: "Certificate ID already exists" }
    }
    return { success: true }
}

/** Corrects a certificate's details; the ID never changes. Returns false if it doesn't exist. */
export async function updateCertificate(
    id: string,
    fields: Pick<Certificate, "candidate_name" | "designation" | "domain" | "tenure_start" | "tenure_end" | "issued_at">
): Promise<boolean> {
    const db = await getDb()
    const result = await db.execute({
        sql: `UPDATE certificates SET candidate_name = ?, designation = ?, domain = ?,
              tenure_start = ?, tenure_end = ?, issued_at = ? WHERE id = ?`,
        args: [fields.candidate_name, fields.designation, fields.domain, fields.tenure_start, fields.tenure_end, fields.issued_at, id],
    })
    return result.rowsAffected > 0
}

/** Revokes (or restores) a certificate. Returns false if it doesn't exist. */
export async function setCertificateRevoked(id: string, revoked: boolean): Promise<boolean> {
    const db = await getDb()
    const result = await db.execute({
        sql: "UPDATE certificates SET revoked_at = ? WHERE id = ?",
        args: [revoked ? new Date().toISOString() : null, id],
    })
    return result.rowsAffected > 0
}

/**
 * The next ACF ID. The MMYY part follows the issue date; the serial runs
 * across the whole cohort, so no two fellows share a number.
 */
export async function generateAcfId(issuedAt: string): Promise<string> {
    const db = await getDb()
    const result = await db.execute("SELECT id FROM certificates WHERE id LIKE 'ACFC1%'")
    const max = result.rows.reduce((m, r) => Math.max(m, Number(String(r.id).slice(-3)) || 0), 0)
    return `${acfIdPrefix(issuedAt)}${String(max + 1).padStart(3, "0")}`
}

/** The next ID for this month (India time): AMBX + month + 2-digit year + 4-digit count. */
export async function generateCertificateId(): Promise<string> {
    const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]
    const [year, month] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()).split("-")
    const prefix = `AMBX${months[Number(month) - 1]}${year.slice(-2)}`

    const db = await getDb()
    const result = await db.execute({
        sql: "SELECT id FROM certificates WHERE id LIKE ?",
        args: [`${prefix}%`],
    })

    const maxNum = result.rows
        .map((r) => String(r.id).match(/^AMBX[A-Z]{3}\d{2}(\d{4})$/))
        .reduce((max, m) => (m ? Math.max(max, parseInt(m[1])) : max), 0)

    return `${prefix}${String(maxNum + 1).padStart(4, "0")}`
}
