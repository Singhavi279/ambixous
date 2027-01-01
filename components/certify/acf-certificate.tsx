"use client"

import type { CSSProperties } from "react"
import { QRCodeSVG } from "qrcode.react"
import { CertificateFrame } from "@/components/certify/certificate-frame"

// The Ambixous Creator Fellowship certificate, issued by Ambixous Innovations LLP.
// Inline styles only, and plain layout, so the PDF capture matches the screen.

interface AcfCertificateProps {
    id: string
    candidateName: string
    /** The fellow's domain specialisation, e.g. "Tech & Product Storytelling". */
    domain: string
    tenureStart: string
    tenureEnd: string
    issueDate: string
    /** When set, the download button is disabled and this explains why. */
    downloadBlockedReason?: string | null
}

// A4 portrait at 72dpi
const WIDTH = 595
const HEIGHT = 842

const INK = "#14213D"
const GOLD = "#94691A" // the only coloured text: reserved for the fellow's name
const RULE = "#C9AE6E"
const BODY = "#3D4658"
const MUTED = "#667085"

const CINZEL = "'Cinzel', serif"
const GARAMOND = "'Cormorant Garamond', serif"
const SANS = "'Montserrat', sans-serif"

const SCOPE = [
    { value: "06", label: "Jury-evaluated projects" },
    { value: "03", label: "Real-world brand briefs", note: "(F&B, Health and FinTech Track)" },
    { value: "16", label: "Weeks of learning" },
]

/** "2026-07-19" -> "19 JULY 2026", without time-zone shifts. */
function formatDate(date: string): string {
    const [y, m, d] = date.split("-").map(Number)
    if (!y || !m || !d) return "DATE"
    const month = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" })
    return `${d} ${month} ${y}`.toUpperCase()
}

// Sized to fit one line (capitals are wider); very long names bottom out and wrap to a second.
function nameFontSize(name: string): number {
    const ems = [...name].reduce((sum, ch) => sum + (ch !== ch.toLowerCase() ? 0.76 : 0.47), 0)
    return Math.max(25, Math.min(54, 470 / ems))
}

const caps = (fontSize: number, letterSpacing: number, color = MUTED, fontWeight = 600): CSSProperties => ({
    fontFamily: SANS,
    fontSize: `${fontSize}px`,
    lineHeight: 1.3,
    fontWeight,
    letterSpacing: `${letterSpacing}px`,
    color,
    textTransform: "uppercase",
})

function SectionHeading({ children }: { children: string }) {
    return (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", width: "100%" }}>
            <div style={{ flex: 1, height: "1px", backgroundColor: RULE }} />
            <div style={caps(8, 1.8, MUTED)}>{children}</div>
            <div style={{ flex: 1, height: "1px", backgroundColor: RULE }} />
        </div>
    )
}

function Signatory({ name, src, height }: { name: string; src: string; height: number }) {
    return (
        <div style={{ width: "170px" }}>
            <div style={{ height: "50px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                <img src={src} alt={`Signature of ${name}`} style={{ height: `${height}px`, width: "auto", maxWidth: "none" }} />
            </div>
            <div style={{ height: "1px", backgroundColor: INK, margin: "2px 0 5px" }} />
            <div style={{ fontFamily: CINZEL, fontSize: "11px", lineHeight: 1.3, fontWeight: 700, color: INK, letterSpacing: "0.8px" }}>
                {name.toUpperCase()}
            </div>
            <div style={{ fontFamily: SANS, fontSize: "7.5px", lineHeight: 1.45, fontWeight: 500, color: BODY }}>
                Co-Founder
                <br />
                Ambixous Innovations LLP
            </div>
        </div>
    )
}

export function AcfCertificate({
    id,
    candidateName,
    domain,
    tenureStart,
    tenureEnd,
    issueDate,
    downloadBlockedReason = null,
}: AcfCertificateProps) {
    const name = candidateName || "Fellow Name"
    const verifyPath = `ambixous.in/certify/${id || "ACFC10726001"}`

    return (
        <CertificateFrame
            width={WIDTH}
            height={HEIGHT}
            filename={`certificate-${id || "preview"}`}
            showDownload
            downloadBlockedReason={downloadBlockedReason}
        >
            {(scale) => (
                <div
                    id="certificate-preview"
                    style={{
                        width: `${WIDTH}px`,
                        height: `${HEIGHT}px`,
                        position: "relative",
                        overflow: "hidden",
                        backgroundColor: "#FDFBF5",
                        transform: `scale(${scale})`,
                        transformOrigin: "top left",
                    }}
                >
                    <img
                        src="/acf-certificate-frame.png"
                        alt=""
                        style={{ position: "absolute", top: 0, left: 0, width: `${WIDTH}px`, height: `${HEIGHT}px`, maxWidth: "none" }}
                    />

                    <div
                        style={{
                            position: "absolute",
                            top: "45px",
                            left: "54px",
                            right: "54px",
                            bottom: "45px",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "space-between",
                            textAlign: "center",
                        }}
                    >
                        {/* Issuer */}
                        <div>
                            <img src="/acf-logo.png" alt="Ambixous" style={{ height: "46px", width: "auto", maxWidth: "none", margin: "0 auto 5px", display: "block" }} />
                            <div style={caps(8.5, 2.6, BODY)}>Creator Studio Initiative</div>
                            <div style={{ ...caps(7.5, 2, MUTED, 500), marginTop: "4px" }}>Cohort 01 · India · 2026</div>
                        </div>

                        {/* Title */}
                        <div>
                            <div style={{ fontFamily: CINZEL, fontSize: "26px", lineHeight: 1.2, fontWeight: 500, color: INK, letterSpacing: "1.6px", whiteSpace: "nowrap" }}>
                                CERTIFICATE OF FELLOWSHIP
                            </div>
                            <div style={{ ...caps(8, 2.2, MUTED, 500), marginTop: "5px" }}>Applied Creator &amp; Commercial Strategy</div>
                        </div>

                        {/* Fellow */}
                        <div style={{ width: "100%" }}>
                            <div style={{ fontFamily: GARAMOND, fontStyle: "italic", fontSize: "17px", lineHeight: 1.2, color: BODY }}>Presented to</div>
                            <div style={{ height: "64px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <div
                                    style={{
                                        fontFamily: GARAMOND,
                                        fontWeight: 600,
                                        fontSize: `${nameFontSize(name)}px`,
                                        lineHeight: 1.1,
                                        letterSpacing: "0.2px",
                                        color: GOLD,
                                        maxWidth: "100%",
                                        overflowWrap: "anywhere",
                                    }}
                                >
                                    {name}
                                </div>
                            </div>
                            <div style={{ width: "300px", height: "1px", backgroundColor: RULE, margin: "2px auto 9px" }} />
                            <div style={caps(8, 1.1, MUTED, 500)}>
                                Domain Specialisation · <span style={{ color: INK }}>{domain || "Domain"}</span>
                            </div>
                        </div>

                        {/* Programme */}
                        <div>
                            <div style={{ ...caps(7.5, 1.7, MUTED, 500), marginBottom: "3px" }}>For successful completion of the</div>
                            <div style={{ fontFamily: CINZEL, fontSize: "17px", lineHeight: 1.4, fontWeight: 600, color: INK, letterSpacing: "1.2px" }}>
                                AMBIXOUS CREATOR FELLOWSHIP
                            </div>
                            <div style={{ fontFamily: GARAMOND, fontStyle: "italic", fontSize: "15px", lineHeight: 1.3, color: BODY }}>
                                A 16-week applied learning and industry evaluation programme
                            </div>
                            <div style={{ ...caps(8.5, 1.1, BODY), marginTop: "5px" }}>
                                {formatDate(tenureStart)} <span style={{ textTransform: "none" }}>to</span> {formatDate(tenureEnd)}
                            </div>
                        </div>

                        {/* Scope */}
                        <div style={{ width: "100%" }}>
                            <SectionHeading>Academic &amp; Practical Scope</SectionHeading>
                            <div style={{ display: "flex", marginTop: "10px" }}>
                                {SCOPE.map(({ value, label, note }, i) => (
                                    <div key={label} style={{ flex: 1, borderLeft: i ? `1px solid ${RULE}` : "none" }}>
                                        <div style={{ fontFamily: CINZEL, fontSize: "24px", lineHeight: 1.2, fontWeight: 500, color: INK }}>{value}</div>
                                        <div style={caps(7.2, 0.8, BODY)}>{label}</div>
                                        {note && (
                                            <div style={{ fontFamily: SANS, fontSize: "7.5px", lineHeight: 1.5, fontWeight: 500, color: MUTED, marginTop: "1px" }}>{note}</div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Recognition */}
                        <div style={{ width: "100%" }}>
                            <SectionHeading>Professional Competency Recognition</SectionHeading>
                            <div style={{ fontFamily: CINZEL, fontSize: "19px", lineHeight: 1.4, fontWeight: 600, letterSpacing: "0.8px", color: INK, marginTop: "9px" }}>
                                Creator-Led Growth Strategist
                            </div>
                            <div style={{ fontFamily: SANS, fontSize: "8.5px", lineHeight: 1.65, color: BODY, fontWeight: 400, maxWidth: "410px", margin: "4px auto 0" }}>
                                Has demonstrated readiness to integrate brand strategy, creative storytelling and multi-format content
                                execution with commercially accountable go-to-market planning.
                            </div>
                            <div style={{ fontFamily: GARAMOND, fontStyle: "italic", fontSize: "14px", lineHeight: 1.3, color: BODY, marginTop: "5px" }}>
                                Connecting creativity with KPIs, ROI and revenue objectives.
                            </div>
                        </div>

                        {/* Signatures and seal */}
                        <div style={{ width: "100%", display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
                            <Signatory name="Avnish Singh" src="/signature-avnish.png" height={58} />
                            <img src="/acf-seal.png" alt="Official seal, Cohort 01" style={{ width: "108px", height: "108px", maxWidth: "none" }} />
                            <Signatory name="Riti Gupta" src="/signature-riti.png" height={56} />
                        </div>

                        {/* Credential */}
                        <div style={{ width: "100%", display: "flex", alignItems: "center", gap: "10px", borderTop: `1px solid ${RULE}`, paddingTop: "7px", textAlign: "left" }}>
                            <QRCodeSVG value={`https://${verifyPath}`} size={42} level="M" fgColor={INK} bgColor="#FDFBF5" style={{ flexShrink: 0 }} />
                            <div style={{ flex: 1, ...caps(7, 0.5, BODY, 500), lineHeight: 1.65 }}>
                                <div>Credential ID: <span style={{ color: INK, fontWeight: 600 }}>{id || "ACFC10726001"}</span></div>
                                <div>Issued: <span style={{ color: INK, fontWeight: 600 }}>{formatDate(issueDate)}</span></div>
                                <div>
                                    Verify at{" "}
                                    <a href={`https://${verifyPath}`} target="_blank" rel="noopener noreferrer" style={{ color: INK, fontWeight: 600, textDecoration: "none", textTransform: "none" }}>
                                        {verifyPath}
                                    </a>
                                </div>
                            </div>
                            <div style={{ textAlign: "right", fontFamily: SANS, fontSize: "7px", lineHeight: 1.65, fontWeight: 500, color: BODY }}>
                                <span style={{ color: INK, fontWeight: 600 }}>Ambixous Innovations LLP</span>
                                <br />
                                LLPIN: ACL-1668
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </CertificateFrame>
    )
}
