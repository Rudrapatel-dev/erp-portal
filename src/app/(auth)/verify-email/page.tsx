"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Building2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("No verification token was provided in the URL.");
      setLoading(false);
      return;
    }

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setSuccess(data.message);
        } else {
          setError(data.error || "Failed to verify email.");
        }
      })
      .catch(() => {
        setError("Network error verifying email. Please try again.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [token]);

  return (
    <div className="py-8">
      {loading ? (
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Verifying your email token...</p>
        </div>
      ) : success ? (
        <div className="space-y-4">
          <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="text-sm font-semibold text-emerald-800">{success}</p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-block bg-blue-600 text-white font-semibold text-xs py-2.5 px-6 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Proceed to Login
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="h-14 w-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="h-8 w-8" />
          </div>
          <p className="text-sm font-semibold text-rose-700">{error}</p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-block text-blue-600 font-semibold text-xs hover:underline"
            >
              Back to Login
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden text-center p-8">
        <div className="h-12 w-12 rounded-2xl bg-blue-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/30">
          <Building2 className="h-7 w-7 text-white" />
        </div>

        <h2 className="text-xl font-bold text-slate-800">Email Verification</h2>

        <Suspense
          fallback={
            <div className="py-8 flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
              <p className="text-xs text-slate-500 font-medium">Loading verification...</p>
            </div>
          }
        >
          <VerifyEmailContent />
        </Suspense>
      </div>
    </div>
  );
}
