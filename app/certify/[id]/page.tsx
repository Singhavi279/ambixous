"use client"

import { useEffect, useState } from "react"
import { CertificatePreview } from "@/components/certify/certificate-preview"
import { AcfCertificate } from "@/components/certify/acf-certificate"
import { programOf } from "@/lib/certificate-rules"
import { CheckCircle, XCircle, ArrowLeft, AlertTriangle, Ban } from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"

interface Certificate {
    id: string
    candidateName: string
    designation: string
    domain: string
    tenureStart: string
    tenureEnd: string
    issuedAt: string
    revokedAt: string | null
}

// "2026-01-17" -> "17 Jan 2026", without time-zone shifts.
function formatDate(dateStr: string): string {
    const [y, m, d] = dateStr.split("-").map(Number)
    if (!y || !m || !d) return dateStr
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    })
}

export default function VerifyCertificatePage() {
    const params = useParams()
    const id = params.id as string

    const [certificate, setCertificate] = useState<Certificate | null>(null)
    const [loading, setLoading] = useState(true)
    // "missing": no such certificate. "unavailable": couldn't check (server or network trouble).
    const [error, setError] = useState<null | "missing" | "unavailable">(null)
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        let cancelled = false
        async function fetchCertificate() {
            setLoading(true)
            setError(null)
            try {
                const res = await fetch(`/api/certificates/${encodeURIComponent(id)}`, { cache: "no-store" })
                if (cancelled) return
                if (res.ok) {
                    const data = await res.json()
                    if (!cancelled) setCertificate(data.certificate)
                } else {
                    setError(res.status === 404 ? "missing" : "unavailable")
                }
            } catch {
                if (!cancelled) setError("unavailable")
            }
            if (!cancelled) setLoading(false)
        }

        if (id) fetchCertificate()
        return () => {
            cancelled = true
        }
    }, [id, attempt])

    if (loading) {
        return (
            <div className="min-h-screen bg-electric-ink flex items-center justify-center">
                <div className="text-warm-white">Verifying certificate...</div>
            </div>
        )
    }

    if (error === "unavailable") {
        return (
            <div className="min-h-screen bg-electric-ink flex items-center justify-center">
                <div className="max-w-md w-full mx-4 text-center">
                    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
                        <AlertTriangle className="mx-auto text-amber-400 mb-4" size={64} />
                        <h1 className="text-2xl font-bold text-warm-white mb-2">Couldn&apos;t check this certificate</h1>
                        <p className="text-slate-gray mb-6">
                            Something went wrong on our side, so we couldn&apos;t confirm{" "}
                            <code className="text-amber-400 break-all">{id}</code> right now. This doesn&apos;t mean
                            it&apos;s invalid. Please try again in a moment.
                        </p>
                        <button
                            onClick={() => setAttempt((a) => a + 1)}
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl
                       bg-ambixous-neon text-electric-ink font-bold
                       hover:bg-ambixous-neon/90 transition-all duration-200"
                        >
                            Try again
                        </button>
                    </div>
                </div>
            </div>
        )
    }

    if (certificate?.revokedAt) {
        return (
            <div className="min-h-screen bg-electric-ink flex items-center justify-center">
                <div className="max-w-md w-full mx-4 text-center">
                    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
                        <Ban className="mx-auto text-red-500 mb-4" size={64} />
                        <h1 className="text-2xl font-bold text-warm-white mb-2">Certificate Revoked</h1>
                        <p className="text-slate-gray mb-6">
                            Certificate <code className="text-red-400 break-all">{certificate.id}</code> was issued by
                            Ambixous but has since been revoked and is no longer valid.
                        </p>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl
                       bg-ambixous-neon text-electric-ink font-bold
                       hover:bg-ambixous-neon/90 transition-all duration-200"
                        >
                            <ArrowLeft size={18} />
                            Back to Home
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    if (error || !certificate) {
        return (
            <div className="min-h-screen bg-electric-ink flex items-center justify-center">
                <div className="max-w-md w-full mx-4 text-center">
                    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
                        <XCircle className="mx-auto text-red-500 mb-4" size={64} />
                        <h1 className="text-2xl font-bold text-warm-white mb-2">
                            Certificate Not Found
                        </h1>
                        <p className="text-slate-gray mb-6">
                            The certificate with ID <code className="text-red-400 break-all">{id}</code> does not exist
                            or may have been removed.
                        </p>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl
                       bg-ambixous-neon text-electric-ink font-bold
                       hover:bg-ambixous-neon/90 transition-all duration-200"
                        >
                            <ArrowLeft size={18} />
                            Back to Home
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-electric-ink">
            {/* Verification Badge */}
            <div className="bg-green-500/10 border-b border-green-500/30">
                <div className="container-width section-padding py-4">
                    <div className="flex items-center justify-center gap-3">
                        <CheckCircle className="text-green-500" size={24} />
                        <span className="text-green-400 font-semibold">
                            Certificate Verified
                        </span>
                    </div>
                </div>
            </div>

            {/* Header */}
            <header className="border-b border-white/10">
                <div className="container-width section-padding py-4 flex items-center justify-between gap-4">
                    <Link
                        href="/"
                        className="flex items-center gap-2 text-slate-gray hover:text-warm-white transition-colors shrink-0"
                    >
                        <ArrowLeft size={18} />
                        <span className="hidden min-[380px]:inline">Back to Home</span>
                        <span className="min-[380px]:hidden">Home</span>
                    </Link>
                    <span className="text-xs sm:text-sm text-slate-gray font-mono truncate">
                        ID: {certificate.id}
                    </span>
                </div>
            </header>

            {/* Certificate */}
            <main className="container-width section-padding py-8">
                <div className="max-w-3xl mx-auto">
                    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 sm:p-6">
                        {programOf(certificate.id) === "acf" ? (
                            <AcfCertificate
                                id={certificate.id}
                                candidateName={certificate.candidateName}
                                domain={certificate.domain}
                                tenureStart={certificate.tenureStart}
                                tenureEnd={certificate.tenureEnd}
                                issueDate={certificate.issuedAt}
                            />
                        ) : (
                        <CertificatePreview
                            id={certificate.id}
                            candidateName={certificate.candidateName}
                            designation={certificate.designation}
                            domain={certificate.domain}
                            tenureStart={certificate.tenureStart}
                            tenureEnd={certificate.tenureEnd}
                            issueDate={certificate.issuedAt}
                            showDownload={true}
                        />
                        )}
                    </div>

                    {/* Certificate Details */}
                    <div className={`mt-8 grid grid-cols-1 min-[400px]:grid-cols-2 ${programOf(certificate.id) === "acf" ? "md:grid-cols-4" : "md:grid-cols-3"} gap-4`}>
                        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                            <p className="text-xs text-slate-gray mb-1">{programOf(certificate.id) === "acf" ? "Fellow" : "Candidate"}</p>
                            <p className="text-warm-white font-semibold">{certificate.candidateName}</p>
                        </div>
                        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                            <p className="text-xs text-slate-gray mb-1">{programOf(certificate.id) === "acf" ? "Issued by" : "Designation"}</p>
                            <p className="text-warm-white font-semibold">{programOf(certificate.id) === "acf" ? "Ambixous Innovations LLP" : certificate.designation}</p>
                        </div>
                        {programOf(certificate.id) === "acf" && (
                            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                                <p className="text-xs text-slate-gray mb-1">Domain specialisation</p>
                                <p className="text-warm-white font-semibold">{certificate.domain}</p>
                            </div>
                        )}
                        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                            <p className="text-xs text-slate-gray mb-1">Issued</p>
                            <p className="text-warm-white font-semibold">
                                {formatDate(certificate.issuedAt)}
                            </p>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    )
}
