"use client"

import html2canvas from "html2canvas"
import jsPDF from "jspdf"

interface GeneratePDFOptions {
    elementId: string
    filename: string
    /** On-page size in CSS pixels. Defaults to A4 portrait at 72dpi. */
    width?: number
    height?: number
}

// The certificate's real size in CSS pixels (A4 portrait at 72dpi). On small
// screens the on-page preview is scaled down with a CSS transform, so the
// capture is always taken from a full-size copy, never from what's on screen.
export async function generateCertificatePDF({
    elementId,
    filename,
    width: CERT_WIDTH = 595,
    height: CERT_HEIGHT = 842,
}: GeneratePDFOptions): Promise<boolean> {
    const element = document.getElementById(elementId)
    if (!element) {
        console.error("Element not found:", elementId)
        return false
    }

    // html2canvas finds each font's baseline with an inline probe image. The site's
    // global `img { display: block }` breaks that and drops all text a few pixels.
    const probeFix = document.createElement("style")
    probeFix.textContent = 'body > div > img[src^="data:image/gif"] { display: inline !important; }'
    document.head.appendChild(probeFix)

    try {
        // Certificate typefaces load from Google Fonts; capture only once they're in.
        await document.fonts.ready

        const canvas = await html2canvas(element, {
            scale: 4, // high resolution for a crisp PDF
            width: CERT_WIDTH,
            height: CERT_HEIGHT,
            // Lay the copy out in a desktop-width window so a phone's narrow
            // viewport can't squeeze or clip it.
            windowWidth: Math.max(window.innerWidth, 1024),
            windowHeight: Math.max(window.innerHeight, CERT_HEIGHT + 200),
            scrollX: 0,
            scrollY: 0,
            useCORS: true,
            allowTaint: false,
            backgroundColor: "#ffffff",
            logging: false,
            imageTimeout: 15000,
            onclone: (clonedDoc) => {
                const clonedElement = clonedDoc.getElementById(elementId)
                if (!clonedElement) return
                // Undo the on-screen scaling, and let the frame around it hold the full size.
                clonedElement.style.transform = "none"
                clonedElement.style.boxShadow = "none"
                const frame = clonedElement.parentElement
                if (frame) {
                    frame.style.width = `${CERT_WIDTH}px`
                    frame.style.height = `${CERT_HEIGHT}px`
                    frame.style.overflow = "visible"
                }
                clonedElement.querySelectorAll<HTMLElement>("*").forEach((el) => {
                    el.style.transition = "none"
                    el.style.animation = "none"
                })
            },
        })

        const landscape = CERT_WIDTH > CERT_HEIGHT
        const pdf = new jsPDF({ orientation: landscape ? "landscape" : "portrait", unit: "mm", format: "a4", compress: true })
        pdf.addImage(canvas.toDataURL("image/png", 1.0), "PNG", 0, 0, landscape ? 297 : 210, landscape ? 210 : 297, undefined, "FAST")
        pdf.save(`${filename}.pdf`)
        return true
    } catch (error) {
        console.error("Failed to generate PDF:", error)
        return false
    } finally {
        probeFix.remove()
    }
}
