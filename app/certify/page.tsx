"use client"

import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { CertificateForm } from "@/components/certify/certificate-form"
import { IssuedCertificates, type IssuedCertificate } from "@/components/certify/issued-certificates"
import { CertificatePreview } from "@/components/certify/certificate-preview"
import { AcfCertificate } from "@/components/certify/acf-certificate"
import { ACF_DESIGNATION, ACF_END, ACF_START, acfIdPrefix, todayInIndia, type Program } from "@/lib/certificate-rules"
import { LogOut, Shield } from "lucide-react"

export interface CertificateFormData {
    id: string
    candidateName: string
    designation: string
    domain: string
    tenureStart: string
    tenureEnd: string
    issueDate: string
}

export type FormMode = "new" | "edit"

// ACF certificates all share the cohort's dates.
const emptyForm = (program: Program): CertificateFormData => ({
    id: "",
    candidateName: "",
    designation: program === "acf" ? ACF_DESIGNATION : "",
    domain: "",
    tenureStart: program === "acf" ? ACF_START : "",
    tenureEnd: program === "acf" ? ACF_END : "",
    issueDate: todayInIndia(),
})

const sameData = (a: CertificateFormData, b: CertificateFormData) =>
    (Object.keys(a) as (keyof CertificateFormData)[]).every((k) => a[k] === b[k])

// `next dev` only: the API already skips the admin check there, so the page does too
// (local setups usually have no Google sign-in keys). Always false in a production build.
const LOCAL_DEV = process.env.NODE_ENV === "development"

const TABS: { program: Program; label: string; issuer: string }[] = [
    { program: "community", label: "Community Certificate", issuer: "Ambixous Community" },
    { program: "acf", label: "ACF Certificate", issuer: "Ambixous Innovations LLP" },
]

export default function CertifyPage() {
    const [program, setProgram] = useState<Program>("community")
    // Remounting per tab keeps each programme's form, ID series and list separate.
    return <Dashboard key={program} program={program} onProgramChange={setProgram} />
}

function Dashboard({ program, onProgramChange }: { program: Program; onProgramChange: (p: Program) => void }) {
    const { data: session, status } = useSession()
    const router = useRouter()
    const isAdmin = LOCAL_DEV || Boolean((session?.user as { isAdmin?: boolean } | undefined)?.isAdmin)

    const [formData, setFormData] = useState<CertificateFormData>(() => emptyForm(program))
    const [mode, setMode] = useState<FormMode>("new")
    // What's stored in the database for the certificate on screen; null until it's saved.
    const [saved, setSaved] = useState<CertificateFormData | null>(null)
    const [isSaving, setIsSaving] = useState(false)
    const [justSaved, setJustSaved] = useState(false)
    const [saveError, setSaveError] = useState<string | null>(null)
    const [isGeneratingId, setIsGeneratingId] = useState(false)
    const [idError, setIdError] = useState<string | null>(null)
    const [listRefreshKey, setListRefreshKey] = useState(0)
    const formTopRef = useRef<HTMLDivElement>(null)

    const isSaved = saved !== null && sameData(saved, formData)

    useEffect(() => {
        if (LOCAL_DEV) return
        if (status === "unauthenticated") {
            router.replace("/certify/sign-in")
        } else if (status === "authenticated" && !isAdmin) {
            router.replace("/certify/sign-in?error=NotAdmin")
        }
    }, [status, isAdmin, router])

    const generateId = useCallback(async () => {
        setIsGeneratingId(true)
        setIdError(null)
        try {
            const res = await fetch(`/api/certificates/generate-id?program=${program}&issued=${formData.issueDate}`)
            if (!res.ok) throw new Error()
            const { id } = await res.json()
            setFormData((prev) => ({ ...prev, id }))
        } catch {
            setIdError("Could not generate an ID. Use the refresh button to try again.")
        } finally {
            setIsGeneratingId(false)
        }
    }, [program, formData.issueDate])

    // First ID once the admin is confirmed.
    const gotFirstId = useRef(false)
    useEffect(() => {
        if ((LOCAL_DEV || status === "authenticated") && isAdmin && !gotFirstId.current) {
            gotFirstId.current = true
            generateId()
        }
    }, [status, isAdmin, generateId])

    const startNew = () => {
        setFormData(emptyForm(program))
        setMode("new")
        setSaved(null)
        setJustSaved(false)
        setSaveError(null)
        generateId()
    }

    // A new ACF ID carries the issue month, so follow the issue date if it changes.
    useEffect(() => {
        if (program === "acf" && mode === "new" && formData.id && formData.issueDate) {
            if (!formData.id.startsWith(acfIdPrefix(formData.issueDate))) generateId()
        }
    }, [program, mode, formData.id, formData.issueDate, generateId])

    const startEdit = (c: IssuedCertificate) => {
        const data: CertificateFormData = {
            id: c.id,
            candidateName: c.candidateName,
            designation: c.designation,
            domain: c.domain,
            tenureStart: c.tenureStart,
            tenureEnd: c.tenureEnd,
            issueDate: c.issuedAt,
        }
        setFormData(data)
        setMode("edit")
        setSaved(data)
        setJustSaved(false)
        setSaveError(null)
        setIdError(null)
        formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }

    const handleSave = async () => {
        setIsSaving(true)
        setSaveError(null)
        const payload = {
            candidateName: formData.candidateName.trim(),
            designation: formData.designation.trim(),
            domain: formData.domain.trim(),
            tenureStart: formData.tenureStart,
            tenureEnd: formData.tenureEnd,
            issuedAt: formData.issueDate,
        }

        try {
            const res =
                mode === "edit"
                    ? await fetch(`/api/certificates/${formData.id}`, {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(payload),
                      })
                    : await fetch("/api/certificates", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: formData.id, ...payload }),
                      })
            const data = await res.json().catch(() => ({}))

            if (res.ok) {
                const stored = {
                    ...formData,
                    candidateName: payload.candidateName,
                    designation: payload.designation,
                    domain: payload.domain,
                }
                setFormData(stored)
                setSaved(stored)
                setJustSaved(true)
                setMode("edit") // further changes correct this certificate rather than issuing another
                setListRefreshKey((k) => k + 1)
            } else if (res.status === 409) {
                setSaveError("That certificate ID was just taken. A new ID has been generated: save again.")
                await generateId()
            } else {
                setSaveError(data.error || "Failed to save certificate")
            }
        } catch {
            setSaveError("Network error. Please try again.")
        } finally {
            setIsSaving(false)
        }
    }

    if (!LOCAL_DEV && (status === "loading" || !session || !isAdmin)) {
        return (
            <div className="min-h-screen bg-electric-ink flex items-center justify-center">
                <div className="text-warm-white">Loading...</div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-electric-ink">
            {/* Header */}
            <header className="border-b border-white/10 bg-electric-ink/95 backdrop-blur-sm">
                <div className="container-width section-padding py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <Shield className="text-ambixous-neon shrink-0" size={24} />
                        <h1 className="text-xl font-bold text-warm-white">
                            Certificate <span className="text-ambixous-neon">Admin</span>
                        </h1>
                    </div>

                    <div className="flex items-center gap-4">
                        <span className="text-sm text-slate-gray hidden sm:block truncate">
                            {session?.user?.email ?? "Local development"}
                        </span>
                        <button
                            onClick={() => signOut({ callbackUrl: "/" })}
                            aria-label="Sign out"
                            className="flex items-center gap-2 px-4 py-2 rounded-lg
                       bg-white/5 border border-white/10
                       text-slate-gray hover:text-warm-white hover:border-white/20
                       transition-all duration-200"
                        >
                            <LogOut size={16} />
                            <span className="hidden sm:inline">Sign out</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="container-width section-padding py-8">
                <div role="tablist" aria-label="Certificate type" className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/5 p-1 sm:inline-grid">
                    {TABS.map((t) => (
                        <button
                            key={t.program}
                            role="tab"
                            aria-selected={program === t.program}
                            onClick={() => onProgramChange(t.program)}
                            className={`rounded-lg px-4 py-2 text-left transition-colors ${
                                program === t.program ? "bg-ambixous-neon text-electric-ink" : "text-slate-gray hover:text-warm-white"
                            }`}
                        >
                            <span className="block text-sm font-bold">{t.label}</span>
                            <span className="block text-xs opacity-80">{t.issuer}</span>
                        </button>
                    ))}
                </div>
                <div ref={formTopRef} className="grid grid-cols-1 lg:grid-cols-12 gap-8 scroll-mt-24">
                    <div className="lg:col-span-5 xl:col-span-4 min-w-0">
                        <CertificateForm
                            program={program}
                            formData={formData}
                            onFormChange={setFormData}
                            mode={mode}
                            onSave={handleSave}
                            onStartNew={startNew}
                            onGenerateId={generateId}
                            isGeneratingId={isGeneratingId}
                            idError={idError}
                            isSaving={isSaving}
                            saveError={saveError}
                            isSaved={isSaved}
                            justSaved={justSaved && isSaved}
                        />
                    </div>

                    {/* Preview */}
                    <div className="lg:col-span-7 xl:col-span-8 min-w-0">
                        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 sm:p-6 lg:sticky lg:top-6">
                            <h2 className="text-xl font-bold text-warm-white mb-6">Live Preview</h2>
                            {(() => {
                                const shared = {
                                    id: formData.id,
                                    candidateName: formData.candidateName,
                                    domain: formData.domain,
                                    tenureStart: formData.tenureStart,
                                    tenureEnd: formData.tenureEnd,
                                    issueDate: formData.issueDate,
                                    downloadBlockedReason: isSaved
                                        ? null
                                        : mode === "edit"
                                          ? "Save your changes to download the updated certificate."
                                          : "Save the certificate first: its verify link only works once it's saved.",
                                }
                                return program === "acf" ? (
                                    <AcfCertificate {...shared} />
                                ) : (
                                    <CertificatePreview {...shared} designation={formData.designation} />
                                )
                            })()}
                        </div>
                    </div>
                </div>

                <IssuedCertificates program={program} refreshKey={listRefreshKey} onEdit={startEdit} />
            </main>
        </div>
    )
}
