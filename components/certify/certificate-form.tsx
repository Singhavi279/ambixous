"use client"

import { useEffect, useState } from "react"
import { Check, AlertTriangle, RefreshCw, Plus, ExternalLink } from "lucide-react"
import type { CertificateFormData, FormMode } from "@/app/certify/page"
import { isCertificateId, LIMITS, validateCertificate, type Program } from "@/lib/certificate-rules"

interface CertificateFormProps {
    program: Program
    formData: CertificateFormData
    onFormChange: (data: CertificateFormData) => void
    mode: FormMode
    onSave: () => Promise<void>
    onStartNew: () => void
    onGenerateId: () => void
    isGeneratingId: boolean
    idError: string | null
    isSaving: boolean
    saveError: string | null
    /** The form matches what's stored: nothing left to save. */
    isSaved: boolean
    /** Saved in this session and unchanged since. */
    justSaved: boolean
}

const inputClass = `w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10
    text-warm-white placeholder-slate-gray
    focus:outline-none focus:border-ambixous-neon/50
    transition-all duration-200`

export function CertificateForm({
    program,
    formData,
    onFormChange,
    mode,
    onSave,
    onStartNew,
    onGenerateId,
    isGeneratingId,
    idError,
    isSaving,
    saveError,
    isSaved,
    justSaved,
}: CertificateFormProps) {
    const [duplicateWarning, setDuplicateWarning] = useState(false)
    const [isCheckingDuplicate, setIsCheckingDuplicate] = useState(false)

    // For a new certificate, warn if a typed ID is already taken.
    useEffect(() => {
        setDuplicateWarning(false)
        if (mode !== "new" || !isCertificateId(formData.id)) {
            setIsCheckingDuplicate(false)
            return
        }
        setIsCheckingDuplicate(true)
        const controller = new AbortController()
        const timeout = setTimeout(async () => {
            try {
                const res = await fetch(`/api/certificates/${formData.id}`, { signal: controller.signal })
                setDuplicateWarning(res.ok)
            } catch {
                // aborted or offline: the server still rejects duplicates on save
            } finally {
                if (!controller.signal.aborted) setIsCheckingDuplicate(false)
            }
        }, 400)
        return () => {
            clearTimeout(timeout)
            controller.abort()
        }
    }, [formData.id, mode])

    const updateField = (field: keyof CertificateFormData, value: string) => {
        onFormChange({ ...formData, [field]: value })
    }

    const validationError = validateCertificate({ ...formData, issuedAt: formData.issueDate }, program)
    // Don't nag about an untouched form; do say why Save is disabled once they've started.
    const hasStarted = Boolean(formData.candidateName || formData.domain || (program === "community" && (formData.designation || formData.tenureStart || formData.tenureEnd)))

    const isSaveDisabled =
        isSaved || isSaving || isGeneratingId || isCheckingDuplicate || duplicateWarning || Boolean(validationError)

    const justIssued = justSaved && !saveError

    return (
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-6">
                <h2 className="text-xl font-bold text-warm-white">
                    {mode === "edit" ? "Edit Certificate" : "New Certificate"}
                </h2>
                {mode === "edit" && (
                    <button
                        onClick={onStartNew}
                        className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm bg-white/5 border border-white/10
                         text-slate-gray hover:text-warm-white hover:border-white/20 transition-all duration-200"
                    >
                        <Plus size={16} /> New
                    </button>
                )}
            </div>

            <div className="space-y-4">
                {/* Certificate ID */}
                <div>
                    <label htmlFor="cert-id" className="block text-sm font-medium text-slate-gray mb-2">
                        Certificate ID
                    </label>
                    <div className="flex gap-2">
                        <div className="flex-1 relative min-w-0">
                            <input
                                id="cert-id"
                                type="text"
                                value={formData.id}
                                readOnly={mode === "edit"}
                                onChange={(e) => updateField("id", e.target.value.toUpperCase().trim())}
                                placeholder={isGeneratingId ? "Generating..." : program === "acf" ? "ACFC10726001" : "AMBXJAN270001"}
                                className={`${inputClass} font-mono text-sm ${duplicateWarning ? "!border-red-500" : ""} ${
                                    mode === "edit" ? "opacity-70 cursor-not-allowed" : ""
                                }`}
                            />
                            {duplicateWarning && (
                                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                    <AlertTriangle className="text-red-500" size={18} />
                                </div>
                            )}
                        </div>
                        {mode === "new" && (
                            <button
                                onClick={onGenerateId}
                                disabled={isGeneratingId}
                                className="px-3 py-3 rounded-lg bg-white/5 border border-white/10
                           text-slate-gray hover:text-ambixous-neon hover:border-ambixous-neon/50
                           transition-all duration-200"
                                title="Generate new ID"
                                aria-label="Generate new ID"
                            >
                                <RefreshCw size={18} className={isGeneratingId ? "animate-spin" : ""} />
                            </button>
                        )}
                    </div>
                    {mode === "edit" && (
                        <p className="mt-1 text-xs text-slate-gray">The ID can&apos;t change once issued.</p>
                    )}
                    {duplicateWarning && <p className="mt-2 text-sm text-red-400">This ID already exists.</p>}
                    {idError && <p className="mt-2 text-sm text-amber-400">{idError}</p>}
                </div>

                {/* Candidate Name */}
                <div>
                    <label htmlFor="cert-name" className="block text-sm font-medium text-slate-gray mb-2">
                        {program === "acf" ? "Fellow Name" : "Candidate Name"}
                    </label>
                    <input
                        id="cert-name"
                        type="text"
                        value={formData.candidateName}
                        maxLength={LIMITS.candidateName}
                        onChange={(e) => updateField("candidateName", e.target.value)}
                        placeholder="Sanskriti Gupta"
                        className={inputClass}
                    />
                </div>

                {program === "community" && (<>
                {/* Designation */}
                <div>
                    <label htmlFor="cert-designation" className="block text-sm font-medium text-slate-gray mb-2">
                        Designation
                    </label>
                    <input
                        id="cert-designation"
                        type="text"
                        value={formData.designation}
                        maxLength={LIMITS.designation}
                        onChange={(e) => updateField("designation", e.target.value)}
                        placeholder="Team Member"
                        className={inputClass}
                    />
                </div>

                {/* Domain/Skills */}
                <div>
                    <label htmlFor="cert-domain" className="block text-sm font-medium text-slate-gray mb-2">
                        Domain / Skills
                    </label>
                    <textarea
                        id="cert-domain"
                        value={formData.domain}
                        maxLength={LIMITS.domain}
                        onChange={(e) => updateField("domain", e.target.value)}
                        placeholder="Community Fundraising, Strategic Outreach, and Membership Expansion"
                        rows={3}
                        className={`${inputClass} resize-none`}
                    />
                    <p className="mt-1 text-xs text-slate-gray text-right">
                        {formData.domain.length}/{LIMITS.domain}
                    </p>
                </div>

                </>)}

                {program === "acf" && (
                    <div>
                        <label htmlFor="cert-domain" className="block text-sm font-medium text-slate-gray mb-2">
                            Domain Specialisation
                        </label>
                        <input
                            id="cert-domain"
                            type="text"
                            value={formData.domain}
                            maxLength={LIMITS.acfDomain}
                            onChange={(e) => updateField("domain", e.target.value)}
                            placeholder="Tech & Product Storytelling"
                            className={inputClass}
                        />
                    </div>
                )}

                {/* Tenure Dates */}
                {program === "community" && (
                <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3">
                    <div className="min-w-0">
                        <label htmlFor="cert-start" className="block text-sm font-medium text-slate-gray mb-2">
                            Tenure Start
                        </label>
                        <input
                            id="cert-start"
                            type="date"
                            value={formData.tenureStart}
                            max={formData.tenureEnd || undefined}
                            onChange={(e) => updateField("tenureStart", e.target.value)}
                            className={`${inputClass} px-3`}
                        />
                    </div>
                    <div className="min-w-0">
                        <label htmlFor="cert-end" className="block text-sm font-medium text-slate-gray mb-2">
                            Tenure End
                        </label>
                        <input
                            id="cert-end"
                            type="date"
                            value={formData.tenureEnd}
                            min={formData.tenureStart || undefined}
                            onChange={(e) => updateField("tenureEnd", e.target.value)}
                            className={`${inputClass} px-3`}
                        />
                    </div>
                </div>

                )}

                {/* Issue Date */}
                <div>
                    <label htmlFor="cert-issued" className="block text-sm font-medium text-slate-gray mb-2">
                        Issue Date
                    </label>
                    <input
                        id="cert-issued"
                        type="date"
                        value={formData.issueDate}
                        onChange={(e) => updateField("issueDate", e.target.value)}
                        className={inputClass}
                    />
                    <p className="mt-1 text-xs text-slate-gray">Defaults to today (India time), editable{program === "acf" && ". The ID follows its month and year."}</p>
                </div>

                {saveError && (
                    <div role="alert" className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                        {saveError}
                    </div>
                )}

                {justIssued && (
                    <div role="status" className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg text-sm space-y-2">
                        <p className="text-green-400">Saved. You can download it from the preview.</p>
                        <a
                            href={`/certify/${formData.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-ambixous-neon hover:underline break-all"
                        >
                            ambixous.in/certify/{formData.id} <ExternalLink size={14} className="shrink-0" />
                        </a>
                    </div>
                )}

                <button
                    onClick={onSave}
                    disabled={isSaveDisabled}
                    className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-bold
            bg-ambixous-neon text-electric-ink hover:bg-ambixous-neon/90
            transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed
            shadow-lg hover:shadow-ambixous-neon/25"
                >
                    <Check size={20} />
                    {isSaving
                        ? "Saving..."
                        : isCheckingDuplicate
                          ? "Checking ID..."
                          : mode === "edit"
                            ? isSaved
                                ? "Saved"
                                : "Save Changes"
                            : "Save Certificate"}
                </button>
                {validationError && hasStarted && !saveError && (
                    <p className="text-sm text-slate-gray">{validationError}</p>
                )}

                {justIssued && (
                    <button
                        onClick={onStartNew}
                        className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium
              bg-white/5 border border-white/10 text-warm-white hover:border-white/20 transition-all duration-200"
                    >
                        <Plus size={18} /> Issue another certificate
                    </button>
                )}
            </div>
        </div>
    )
}
