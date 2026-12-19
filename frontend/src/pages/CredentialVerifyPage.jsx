import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Info, XCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function CredentialVerifyPage() {
  const { credentialId } = useParams();
  const { credentials } = useAuth();
  const [lookupId, setLookupId] = useState(credentialId || credentials[0]?.id || "CRD-2026-8841");

  const found = credentials.find(
    (c) => c.id.toLowerCase() === lookupId.trim().toLowerCase()
  );

  const checkRows = found
    ? [
        {
          title: "1. Digital Signature Validity (Mock Check)",
          ...found.checks.signatureValidity,
        },
        {
          title: "2. Trusted Issuer",
          ...found.checks.trustedIssuer,
        },
        {
          title: "3. Expiration Status",
          ...found.checks.expirationStatus,
        },
        {
          title: "4. Revocation Status",
          ...found.checks.revocationStatus,
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-[820px] px-4 py-6">
      <Link
        to="/credentials"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66C2] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Digital Credentials
      </Link>

      <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
        <h1 className="text-xl font-semibold text-[#191919]">Credential Verification</h1>
        <p className="mt-1 text-xs text-[#666666]">
          Inspect four independent verification checks for any Credentia credential ID.
        </p>

        {/* Honest Mock Verification Notice */}
        <div className="mt-4 flex items-start gap-2.5 rounded-md border border-[#D9DDE3] bg-[#E8F3FF] p-3 text-xs text-[#191919]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0A66C2]" />
          <div>
            <strong>Demo Verification Notice:</strong> This page uses mock verification records. It does not perform real cryptographic signature verification until backend signing keys are integrated.
          </div>
        </div>

        {/* Lookup Input */}
        <div className="mt-4 flex flex-wrap gap-2">
          <input
            type="text"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="Enter Credential ID (e.g. CRD-2026-8841)"
            className="flex-1 rounded border border-[#D9DDE3] px-3 py-2 font-mono text-xs text-[#191919] focus:border-[#0A66C2] focus:outline-none"
          />
          <div className="flex flex-wrap gap-1.5">
            {credentials.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setLookupId(c.id)}
                className={`rounded border px-2.5 py-1.5 font-mono text-[11px] ${
                  lookupId === c.id
                    ? "border-[#0A66C2] bg-[#E8F3FF] font-semibold text-[#0A66C2]"
                    : "border-[#D9DDE3] bg-white text-[#666666] hover:bg-[#F3F2EF]"
                }`}
              >
                {c.id}
              </button>
            ))}
          </div>
        </div>

        {!found ? (
          <div className="mt-6 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-5 text-center text-sm text-[#666666]">
            No mock credential found matching <span className="font-mono font-semibold">{lookupId}</span>.
          </div>
        ) : (
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4">
              <div>
                <div className="text-xs text-[#666666]">
                  {found.id} · Issued {found.issueDate}
                </div>
                <div className="text-base font-semibold text-[#191919]">
                  {found.skillName} (Level {found.verifiedLevel} · {found.levelLabel})
                </div>
                <div className="text-xs text-[#666666]">
                  Holder: {found.holderName} · Issuer: {found.issuer}
                </div>
              </div>

              <span
                className={`rounded px-3 py-1 text-xs font-semibold ${
                  found.status === "Active"
                    ? "bg-[#E6F4EA] text-[#188038]"
                    : found.status === "Expired"
                      ? "bg-[#FEF7E0] text-[#B7791F]"
                      : "bg-[#FCE8E6] text-[#C5221F]"
                }`}
              >
                Overall Status: {found.status}
              </span>
            </div>

            {/* 4 Separate Verification Checks */}
            <div className="mt-4 space-y-3">
              {checkRows.map((row) => (
                <div
                  key={row.title}
                  className="flex items-start justify-between gap-4 rounded-md border border-[#D9DDE3] bg-white p-4"
                >
                  <div className="flex items-start gap-3">
                    {row.passed ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#188038]" />
                    ) : (
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#C5221F]" />
                    )}
                    <div>
                      <div className="text-sm font-semibold text-[#191919]">{row.title}</div>
                      <p className="mt-0.5 text-xs text-[#666666]">{row.detail}</p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded px-2.5 py-1 text-xs font-semibold ${
                      row.passed
                        ? "bg-[#E6F4EA] text-[#188038]"
                        : "bg-[#FCE8E6] text-[#C5221F]"
                    }`}
                  >
                    {row.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
