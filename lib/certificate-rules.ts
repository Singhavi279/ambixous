// Rules shared by the certify admin (browser) and the certificates API (server).

// AMBX + issue month + 2-digit year + a 4-digit count within that month, e.g. AMBXJAN270001.
export const CERT_ID_PATTERN = /^AMBX[A-Z]{3}\d{6}$/

export const LIMITS = {
    candidateName: 60,
    designation: 60,
    domain: 200,
} as const

/** Today's date (YYYY-MM-DD) in India, whatever the device or server time zone. */
export function todayInIndia(): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export interface CertificateInput {
    id: string
    candidateName: string
    designation: string
    domain: string
    tenureStart: string
    tenureEnd: string
    issuedAt: string
}

/** Returns an error message for the first problem found, or null if the input is valid. */
export function validateCertificate(c: CertificateInput): string | null {
    if (!CERT_ID_PATTERN.test(c.id)) return "Certificate ID must look like AMBXJAN270001. Use the refresh button to generate one."
    if (!c.candidateName.trim()) return "Candidate name is required"
    if (!c.designation.trim()) return "Designation is required"
    if (!c.domain.trim()) return "Domain / skills is required"
    if (c.candidateName.length > LIMITS.candidateName) return `Candidate name must be ${LIMITS.candidateName} characters or fewer`
    if (c.designation.length > LIMITS.designation) return `Designation must be ${LIMITS.designation} characters or fewer`
    if (c.domain.length > LIMITS.domain) return `Domain / skills must be ${LIMITS.domain} characters or fewer`
    if (!DATE_PATTERN.test(c.tenureStart) || !DATE_PATTERN.test(c.tenureEnd)) return "Tenure start and end dates are required"
    if (c.tenureEnd < c.tenureStart) return "Tenure end can't be before tenure start"
    if (!DATE_PATTERN.test(c.issuedAt)) return "Issue date is required"
    return null
}
