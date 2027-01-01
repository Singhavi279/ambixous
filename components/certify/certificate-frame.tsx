"use client"

import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Download } from "lucide-react"
import { generateCertificatePDF } from "@/lib/pdf-generator"

/**
 * Scales a fixed-size certificate to fit its box and offers the PDF download.
 * The child must render the element with id="certificate-preview".
 */
export function CertificateFrame({
    width,
    height,
    filename,
    showDownload,
    downloadBlockedReason,
    children,
}: {
    width: number
    height: number
    filename: string
    showDownload: boolean
    downloadBlockedReason: string | null
    children: (scale: number) => ReactNode
}) {
    const [isGenerating, setIsGenerating] = useState(false)
    const [downloadError, setDownloadError] = useState<string | null>(null)
    const [scale, setScale] = useState(1)
    const outerRef = useRef<HTMLDivElement>(null)

    useLayoutEffect(() => {
        const outer = outerRef.current
        if (!outer) return
        const fit = () => setScale(Math.min(outer.clientWidth / width, 1))
        fit()
        const observer = new ResizeObserver(fit)
        observer.observe(outer)
        return () => observer.disconnect()
    }, [width])

    const handleDownload = async () => {
        setIsGenerating(true)
        setDownloadError(null)
        const ok = await generateCertificatePDF({ elementId: "certificate-preview", filename, width, height })
        if (!ok) setDownloadError("PDF generation failed. Please try again.")
        setIsGenerating(false)
    }

    return (
        <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
            {/* Measures the available width */}
            <div ref={outerRef} style={{ width: "100%" }}>
                {/* Occupies the certificate's scaled size, so the page lays out around it */}
                <div
                    data-certificate-frame
                    style={{ width: `${width * scale}px`, height: `${height * scale}px`, margin: "0 auto", overflow: "hidden" }}
                >
                    {children(scale)}
                </div>
            </div>

            {showDownload && (
                <div className="mt-4 flex flex-col items-center gap-2">
                    <button
                        onClick={handleDownload}
                        disabled={isGenerating || Boolean(downloadBlockedReason)}
                        className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium
                       bg-signal-blue/20 text-signal-blue border border-signal-blue/30
                       hover:bg-signal-blue/30 hover:border-signal-blue/50 transition-all duration-300
                       disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Download size={18} />
                        {isGenerating ? "Generating PDF..." : "Download as PDF"}
                    </button>
                    {downloadBlockedReason && <p className="text-sm text-slate-gray">{downloadBlockedReason}</p>}
                    {downloadError && <p className="text-sm text-red-400">{downloadError}</p>}
                </div>
            )}
        </div>
    )
}
