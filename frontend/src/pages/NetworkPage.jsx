import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Search, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { CONNECTION_REQUESTS, NETWORK_PEOPLE } from "../data/network";

export default function NetworkPage() {
  const {
    connectedIds,
    toggleConnect,
    followingIds,
    toggleFollow,
    pendingRequestIds,
    respondToRequest,
  } = useAuth();

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");

  const activeRequests = CONNECTION_REQUESTS.filter((r) =>
    pendingRequestIds.includes(r.id)
  );

  const filteredPeople = NETWORK_PEOPLE.filter((person) => {
    if (roleFilter !== "All" && person.role !== roleFilter) return false;
    const q = query.trim().toLowerCase();
    if (
      q &&
      !person.name.toLowerCase().includes(q) &&
      !person.headline.toLowerCase().includes(q) &&
      !person.skills.some((s) => s.toLowerCase().includes(q))
    ) {
      return false;
    }
    return true;
  });

  const professionals = filteredPeople.filter((p) => p.role === "Professional");
  const students = filteredPeople.filter((p) => p.role === "Student");

  function renderPersonCard(person) {
    const isConnected = connectedIds.includes(person.id);
    const isFollowing = followingIds.includes(person.id);
    const profilePath = person.role === "Professional" ? "/profile/professional" : "/profile";

    return (
      <div
        key={person.id}
        className="flex flex-col justify-between rounded-lg border border-[#D9DDE3] bg-white p-4"
      >
        <div>
          <div className="flex items-start gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
              style={{ backgroundColor: person.avatarColor }}
            >
              {person.initials}
            </div>
            <div className="min-w-0">
              <Link
                to={profilePath}
                className="block truncate text-sm font-semibold text-[#191919] hover:text-[#0A66C2] hover:underline"
              >
                {person.name}
              </Link>
              <p className="mt-0.5 text-xs text-[#666666]">{person.headline}</p>
              <div className="mt-1 inline-block rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]">
                {person.rank}
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {person.skills.map((sk) => (
              <span
                key={sk}
                className="rounded border border-[#D9DDE3] bg-[#F8F9FA] px-2 py-0.5 text-[11px] text-[#191919]"
              >
                {sk}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 flex gap-2 border-t border-[#F3F2EF] pt-3">
          <button
            type="button"
            onClick={() => toggleConnect(person.id)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded border py-1.5 text-xs font-semibold ${
              isConnected
                ? "border-[#D9DDE3] bg-[#F3F2EF] text-[#666666]"
                : "border-[#0A66C2] bg-white text-[#0A66C2] hover:bg-[#E8F3FF]"
            }`}
          >
            {isConnected ? <Check className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
            {isConnected ? "Connected" : "Connect"}
          </button>

          <button
            type="button"
            onClick={() => toggleFollow(person.id)}
            className={`rounded border px-3 py-1.5 text-xs font-semibold ${
              isFollowing
                ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                : "border-[#D9DDE3] bg-white text-[#666666] hover:bg-[#F3F2EF]"
            }`}
          >
            {isFollowing ? "Following" : "Follow"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      {/* Search People Bar */}
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-[#191919]">My Network</h1>
            <p className="mt-0.5 text-xs text-[#666666]">
              Connect with verified students and industry professionals across Credentia.
            </p>
          </div>
          <div className="text-xs text-[#666666]">
            Connections: <strong className="text-[#191919]">{connectedIds.length}</strong> · Following:{" "}
            <strong className="text-[#191919]">{followingIds.length}</strong>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search people by name, role, or verified skill..."
              className="h-9 w-full rounded border border-[#D9DDE3] bg-white pl-9 pr-3 text-xs text-[#191919] focus:border-[#0A66C2] focus:outline-none"
            />
          </div>

          <div className="flex gap-1.5">
            {["All", "Professional", "Student"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRoleFilter(tab)}
                className={`rounded border px-3 py-1.5 text-xs font-medium ${
                  roleFilter === tab
                    ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                    : "border-[#D9DDE3] bg-white text-[#666666] hover:text-[#191919]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Connection Requests */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <h2 className="text-sm font-semibold text-[#191919]">
          Connection Requests ({activeRequests.length})
        </h2>
        {activeRequests.length === 0 ? (
          <p className="mt-2 text-xs text-[#666666]">No pending connection requests.</p>
        ) : (
          <div className="mt-3 divide-y divide-[#F3F2EF]">
            {activeRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                    style={{ backgroundColor: req.avatarColor }}
                  >
                    {req.initials}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#191919]">{req.name}</div>
                    <div className="text-xs text-[#666666]">{req.headline}</div>
                    <div className="mt-0.5 text-[11px] font-medium text-[#0A66C2]">
                      {req.rank} · <span className="text-[#666666]">{req.mutualText}</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => respondToRequest(req.id)}
                    className="rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#666666] hover:bg-[#F3F2EF]"
                  >
                    Ignore
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleConnect(req.id);
                      respondToRequest(req.id);
                    }}
                    className="rounded bg-[#0A66C2] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Suggested Professionals */}
      {professionals.length > 0 && (
        <section>
          <h2 className="mb-3 text-base font-semibold text-[#191919]">
            Suggested Professionals
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {professionals.map(renderPersonCard)}
          </div>
        </section>
      )}

      {/* Suggested Students */}
      {students.length > 0 && (
        <section>
          <h2 className="mb-3 text-base font-semibold text-[#191919]">Suggested Students</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {students.map(renderPersonCard)}
          </div>
        </section>
      )}
    </div>
  );
}
