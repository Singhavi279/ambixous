// Rules shared by the certify admin (browser) and the certificates API (server).

// Two programmes, told apart by the ID:
//  community (Ambixous Community):   AMBX + month name + YY + 4-digit count, e.g. AMBXJAN270001
//  acf (Ambixous Innovations LLP):   ACFC1 + MM + YY + 3-digit serial, e.g. ACFC10726001
export type Program = "community" | "acf"

const COMMUNITY_ID = /^AMBX[A-Z]{3}\d{6}$/
const ACF_ID = /^ACFC1(0[1-9]|1[0-2])\d{5}$/

export const isCertificateId = (id: string) => COMMUNITY_ID.test(id) || ACF_ID.test(id)
export const programOf = (id: string): Program => (id.startsWith("ACF") ? "acf" : "community")

/** "2026-07-19" -> "ACFC10726": the ACF ID prefix for an issue date. */
export const acfIdPrefix = (issuedAt: string) => `ACFC1${issuedAt.slice(5, 7)}${issuedAt.slice(2, 4)}`

/** The same for every Cohort 01 fellow. */
export const ACF_DESIGNATION = "Creator Fellow"
export const ACF_START = "2026-03-29"
export const ACF_END = "2026-07-19"

export const LIMITS = {
    candidateName: 60,
    designation: 60,
    domain: 200,
    acfDomain: 50, // one line on the certificate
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
export function validateCertificate(c: CertificateInput, program: Program = programOf(c.id)): string | null {
    if (program === "acf" ? !ACF_ID.test(c.id) : !COMMUNITY_ID.test(c.id))
        return `Certificate ID must look like ${program === "acf" ? "ACFC10726001" : "AMBXJAN270001"}. Use the refresh button to generate one.`
    if (!c.candidateName.trim()) return "Candidate name is required"
    if (program === "community" && !c.designation.trim()) return "Designation is required"
    if (!c.domain.trim()) return program === "acf" ? "Domain specialisation is required" : "Domain / skills is required"
    if (program === "acf" && c.domain.length > LIMITS.acfDomain) return `Domain specialisation must be ${LIMITS.acfDomain} characters or fewer`
    if (c.candidateName.length > LIMITS.candidateName) return `Candidate name must be ${LIMITS.candidateName} characters or fewer`
    if (c.designation.length > LIMITS.designation) return `Designation must be ${LIMITS.designation} characters or fewer`
    if (c.domain.length > LIMITS.domain) return `Domain / skills must be ${LIMITS.domain} characters or fewer`
    if (!DATE_PATTERN.test(c.tenureStart) || !DATE_PATTERN.test(c.tenureEnd)) return "Start and end dates are required"
    if (c.tenureEnd < c.tenureStart) return "End date can't be before the start date"
    if (!DATE_PATTERN.test(c.issuedAt)) return "Issue date is required"
    return null
}
