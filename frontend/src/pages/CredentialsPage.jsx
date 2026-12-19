import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, ShieldAlert, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { CREDENTIAL_HISTORY } from "../data/credentials";

const TABS = ["All", "Active", "Expired", "Revoked", "History"];

export default function CredentialsPage() {
  const { credentials } = useAuth();
  const [activeTab, setActiveTab] = useState("All");

  const filtered =
    activeTab === "All"
      ? credentials
      : credentials.filter((c) => c.status === activeTab);

  function statusStyle(status) {
    if (status === "Active") return "bg-[#E6F4EA] text-[#188038]";
    if (status === "Expired") return "bg-[#FEF7E0] text-[#B7791F]";
    return "bg-[#FCE8E6] text-[#C5221F]";
  }

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div>
          <h1 className="text-xl font-semibold text-[#191919]">Digital Credentials</h1>
          <p className="mt-1 text-xs text-[#666666]">
            Manage verified skill credentials, expiration windows, and verification checks (mock registry data).
          </p>
        </div>

        <Link
          to="/credentials/verify"
          className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
        >
          Open Verification Lookup
        </Link>
      </div>

      {/* Tabs */}
      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded border px-3.5 py-1.5 text-xs font-medium ${
              activeTab === tab
                ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                : "border-[#D9DDE3] bg-white text-[#666666] hover:text-[#191919]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "History" ? (
        <div className="mt-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#191919]">Credential Ledger History</h2>
          <div className="mt-3 divide-y divide-[#F3F2EF]">
            {CREDENTIAL_HISTORY.map((entry) => (
              <div key={`${entry.date}-${entry.action}`} className="flex flex-wrap justify-between gap-2 py-2.5 text-xs">
                <span className="text-[#191919]">{entry.action}</span>
                <span className="text-[#666666]">{entry.date}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {filtered.map((cred) => (
            <div
              key={cred.id}
              className="flex flex-col justify-between rounded-lg border border-[#D9DDE3] bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-[#666666]">
                      Credential ID: <span className="font-mono text-[#191919]">{cred.id}</span>
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-[#191919]">
                      {cred.skillName}
                    </h2>
                  </div>

                  <span className={`rounded px-2.5 py-1 text-xs font-semibold ${statusStyle(cred.status)}`}>
                    {cred.status}
                  </span>
                </div>

                <div className="mt-3 inline-flex items-center gap-1.5 rounded bg-[#E8F3FF] px-2.5 py-1 text-xs font-semibold text-[#0A66C2]">
                  {cred.status === "Active" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#188038]" />
                  ) : cred.status === "Expired" ? (
                    <Clock className="h-3.5 w-3.5 text-[#B7791F]" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5 text-[#C5221F]" />
                  )}
                  Verified Level {cred.verifiedLevel} ({cred.levelLabel})
                </div>

                <p className="mt-3 text-xs text-[#666666]">{cred.evidenceSummary}</p>

                <dl className="mt-4 grid grid-cols-2 gap-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs">
                  <div>
                    <dt className="text-[#666666]">Issuer</dt>
                    <dd className="font-medium text-[#191919]">{cred.issuer}</dd>
                  </div>
                  <div>
                    <dt className="text-[#666666]">Holder</dt>
                    <dd className="font-medium text-[#191919]">{cred.holderName}</dd>
                  </div>
                  <div>
                    <dt className="text-[#666666]">Issue Date</dt>
                    <dd className="font-medium text-[#191919]">{cred.issueDate}</dd>
                  </div>
                  <div>
                    <dt className="text-[#666666]">Expiry Date</dt>
                    <dd className="font-medium text-[#191919]">{cred.expiryDate}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#F3F2EF] pt-3">
                <span className="inline-flex items-center gap-1 text-[11px] text-[#666666]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0A66C2]" />
                  Mock registry entry
                </span>
                <Link
                  to={`/credentials/verify/${cred.id}`}
                  className="rounded border border-[#0A66C2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
                >
                  Verify Credential
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
