"use client"

import { signIn, signOut, useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { FcGoogle } from "react-icons/fc"

export default function SignInPage() {
    const { data: session, status } = useSession()
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const email = session?.user?.email
    const isAdmin = Boolean((session?.user as { isAdmin?: boolean } | undefined)?.isAdmin)
    const signedInNotAdmin = status === "authenticated" && !isAdmin

    // Already an admin: go straight to the dashboard.
    useEffect(() => {
        if (status === "authenticated" && isAdmin) router.replace("/certify")
    }, [status, isAdmin, router])

    // next-auth sends failed Google sign-ins back here with ?error=...
    useEffect(() => {
        const code = new URLSearchParams(window.location.search).get("error")
        if (code && code !== "NotAdmin") setError("Google sign-in didn't complete. Please try again.")
    }, [])

    const handleSignIn = async () => {
        setIsLoading(true)
        setError(null)
        try {
            // prompt=select_account lets someone signed in with the wrong Google account pick another.
            await signIn("google", { callbackUrl: "/certify", redirect: true }, { prompt: "select_account" })
        } catch {
            setError("Failed to sign in. Please try again.")
            setIsLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-electric-ink flex items-center justify-center">
            <div className="max-w-md w-full mx-4">
                <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 sm:p-8 text-center">
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-warm-white mb-2">
                            Certificate <span className="text-ambixous-neon">Admin</span>
                        </h1>
                        <p className="text-slate-gray">Sign in to manage certificates</p>
                    </div>

                    {error && (
                        <div role="alert" className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                            {error}
                        </div>
                    )}

                    {signedInNotAdmin ? (
                        <div role="alert" className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-left">
                            <p className="text-red-400 font-medium">This account doesn&apos;t have admin access</p>
                            <p className="text-slate-gray mt-1 break-all">
                                You&apos;re signed in as {email}. Sign in with an authorized account instead.
                            </p>
                        </div>
                    ) : (
                        <div className="mb-6 p-4 bg-ambixous-neon/10 border border-ambixous-neon/30 rounded-lg">
                            <p className="text-sm text-ambixous-neon">Admin access only</p>
                            <p className="text-xs text-slate-gray mt-1">Only authorized email addresses can sign in</p>
                        </div>
                    )}

                    {signedInNotAdmin ? (
                        <button
                            onClick={() => signOut({ callbackUrl: "/certify/sign-in" })}
                            className="w-full flex items-center justify-center gap-3 px-6 py-4 rounded-xl font-medium
              bg-white text-gray-800 hover:bg-gray-100 transition-all duration-300"
                        >
                            Sign out and switch account
                        </button>
                    ) : (
                        <button
                            onClick={handleSignIn}
                            disabled={isLoading || status === "loading"}
                            className="w-full flex items-center justify-center gap-3 px-6 py-4 rounded-xl font-medium
              bg-white text-gray-800 hover:bg-gray-100 transition-all duration-300
              disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <FcGoogle size={24} />
                            {isLoading ? "Signing in..." : "Sign in with Google"}
                        </button>
                    )}

                    <a
                        href="/"
                        className="block mt-6 text-sm text-slate-gray hover:text-warm-white transition-colors"
                    >
                        ← Back to home
                    </a>
                </div>
            </div>
        </div>
    )
}
