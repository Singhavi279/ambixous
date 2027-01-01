"use client"

import { useEffect, useState } from "react"
import type { Program } from "@/lib/certificate-rules"
import { ExternalLink, Pencil, RefreshCw, Search } from "lucide-react"

export interface IssuedCertificate {
    id: string
    candidateName: string
    designation: string
    domain: string
    tenureStart: string
    tenureEnd: string
    issuedAt: string
    revokedAt: string | null
}

export function IssuedCertificates({
    program,
    refreshKey,
    onEdit,
}: {
    program: Program
    refreshKey: number
    onEdit: (certificate: IssuedCertificate) => void
}) {
    const [certificates, setCertificates] = useState<IssuedCertificate[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [actionError, setActionError] = useState<string | null>(null)
    const [busyId, setBusyId] = useState<string | null>(null)
    const [query, setQuery] = useState("")
    const [reloadKey, setReloadKey] = useState(0)

    useEffect(() => {
        let cancelled = false
        setLoading(true)
        setError(null)
        fetch(`/api/certificates?program=${program}`, { cache: "no-store" })
            .then(async (res) => {
                if (!res.ok) throw new Error()
                const data = await res.json()
                if (!cancelled) setCertificates(data.certificates)
            })
            .catch(() => {
                if (!cancelled) setError("Could not load issued certificates")
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [program, refreshKey, reloadKey])

    const setRevoked = async (c: IssuedCertificate, revoked: boolean) => {
        const verb = revoked ? "Revoke" : "Restore"
        const consequence = revoked
            ? "Its public page will say it has been revoked. You can restore it later."
            : "Its public page will show it as valid again."
        if (!window.confirm(`${verb} ${c.id} for ${c.candidateName}?\n\n${consequence}`)) return

        setBusyId(c.id)
        setActionError(null)
        try {
            const res = await fetch(`/api/certificates/${c.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ revoked }),
            })
            if (!res.ok) throw new Error()
            const { certificate } = await res.json()
            setCertificates((list) => list.map((x) => (x.id === c.id ? certificate : x)))
        } catch {
            setActionError(`Could not ${verb.toLowerCase()} ${c.id}. Please try again.`)
        } finally {
            setBusyId(null)
        }
    }

    const q = query.trim().toLowerCase()
    const filtered = q
        ? certificates.filter((c) =>
              [c.id, c.candidateName, c.designation, c.domain].some((v) => v.toLowerCase().includes(q))
          )
        : certificates

    const actions = (c: IssuedCertificate) => (
        <div className="flex items-center justify-end gap-3 whitespace-nowrap">
            <a
                href={`/certify/${c.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-ambixous-neon hover:underline"
            >
                Open <ExternalLink size={14} />
            </a>
            <button
                onClick={() => onEdit(c)}
                className="inline-flex items-center gap-1 text-slate-gray hover:text-warm-white"
            >
                <Pencil size={14} /> Edit
            </button>
            <button
                onClick={() => setRevoked(c, !c.revokedAt)}
                disabled={busyId === c.id}
                className={`disabled:opacity-50 ${c.revokedAt ? "text-green-400 hover:text-green-300" : "text-red-400 hover:text-red-300"}`}
            >
                {busyId === c.id ? "..." : c.revokedAt ? "Restore" : "Revoke"}
            </button>
        </div>
    )

    const revokedBadge = (
        <span className="ml-2 px-2 py-0.5 rounded-full text-xs bg-red-500/15 text-red-400 border border-red-500/30">
            Revoked
        </span>
    )

    return (
        <section className="mt-8 bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <h2 className="text-xl font-bold text-warm-white">
                    Issued Certificates{" "}
                    <span className="text-sm font-normal text-slate-gray">({certificates.length})</span>
                </h2>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-none">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-gray" />
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search name, ID, domain"
                            aria-label="Search certificates"
                            className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-warm-white placeholder:text-slate-gray focus:outline-none focus:border-white/30"
                        />
                    </div>
                    <button
                        onClick={() => setReloadKey((k) => k + 1)}
                        aria-label="Refresh list"
                        className="p-2 rounded-lg bg-white/5 border border-white/10 text-slate-gray hover:text-warm-white hover:border-white/20 transition-all duration-200"
                    >
                        <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                    </button>
                </div>
            </div>

            {actionError && <p role="alert" className="mb-4 text-sm text-red-400">{actionError}</p>}

            {error ? (
                <p className="text-sm text-red-400">{error}</p>
            ) : filtered.length === 0 ? (
                <p className="text-sm text-slate-gray">
                    {loading ? "Loading..." : q ? "No certificates match your search." : "No certificates issued yet."}
                </p>
            ) : (
                <>
                    {/* Phones: one card per certificate */}
                    <ul className="md:hidden space-y-3">
                        {filtered.map((c) => (
                            <li key={c.id} className="rounded-xl border border-white/10 p-4 text-sm">
                                <div className="flex items-start justify-between gap-3">
                                    <p className="font-semibold text-warm-white">
                                        {c.candidateName}
                                        {c.revokedAt && revokedBadge}
                                    </p>
                                    <span className="text-slate-gray whitespace-nowrap">{c.issuedAt}</span>
                                </div>
                                <p className="mt-1 text-slate-gray">{c.designation}</p>
                                <p className="mt-1 font-mono text-xs text-slate-gray break-all">{c.id}</p>
                                <div className="mt-3 pt-3 border-t border-white/5">{actions(c)}</div>
                            </li>
                        ))}
                    </ul>

                    {/* Tablets and up: table */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead>
                                <tr className="text-slate-gray border-b border-white/10">
                                    <th className="py-2 pr-4 font-medium">Certificate ID</th>
                                    <th className="py-2 pr-4 font-medium">Candidate</th>
                                    <th className="py-2 pr-4 font-medium">Designation</th>
                                    <th className="py-2 pr-4 font-medium hidden xl:table-cell">Domain</th>
                                    <th className="py-2 pr-4 font-medium">Issued</th>
                                    <th className="py-2 font-medium text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((c) => (
                                    <tr key={c.id} className={`border-b border-white/5 text-warm-white ${c.revokedAt ? "opacity-70" : ""}`}>
                                        <td className="py-3 pr-4 font-mono text-xs">{c.id}</td>
                                        <td className="py-3 pr-4">
                                            {c.candidateName}
                                            {c.revokedAt && revokedBadge}
                                        </td>
                                        <td className="py-3 pr-4">{c.designation}</td>
                                        <td className="py-3 pr-4 hidden xl:table-cell text-slate-gray">{c.domain}</td>
                                        <td className="py-3 pr-4 whitespace-nowrap">{c.issuedAt}</td>
                                        <td className="py-3">{actions(c)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </section>
    )
}
