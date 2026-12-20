import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, MessageSquare, Search, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { CONNECTION_REQUESTS, NETWORK_PEOPLE } from "../data/network";
import { professionalApi, socialService } from "../api/services";
import Modal from "../components/Modal";

export default function NetworkPage() {
  const {
    currentUser,
    connectedIds,
    toggleConnect,
    followingIds,
    toggleFollow,
    pendingRequestIds,
    respondToRequest,
  } = useAuth();

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [mentors, setMentors] = useState([]);
  const [mentorsLoading, setMentorsLoading] = useState(true);
  const [mentorModal, setMentorModal] = useState(null);
  const [mentorTopic, setMentorTopic] = useState("Backend Architecture & Career Guidance");
  const [mentorMsg, setMentorMsg] = useState("");
  const [mentorFeedback, setMentorFeedback] = useState("");
  const [livePeople, setLivePeople] = useState([]);
  const [liveConnections, setLiveConnections] = useState({ accepted: [], incoming: [], outgoing: [] });

  async function loadNetworkData() {
    try {
      const [peopleRes, connRes] = await Promise.all([
        socialService.searchPeople(),
        socialService.getConnections(),
      ]);
      if (Array.isArray(peopleRes?.data)) setLivePeople(peopleRes.data);
      if (connRes?.data) setLiveConnections(connRes.data);
    } catch {
      // fallback to static if unauthenticated
    }
  }

  useEffect(() => {
    loadNetworkData();
    professionalApi
      .listMentors()
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.items || [];
        setMentors(list);
      })
      .catch(() => setMentors([]))
      .finally(() => setMentorsLoading(false));
  }, [currentUser?.user_id]);

  async function handleConnectPerson(person) {
    if (person.isLive) {
      try {
        await socialService.requestConnection(person.id);
        await loadNetworkData();
      } catch (err) {
        setMentorFeedback(err.message);
      }
      return;
    }
    toggleConnect(person.id);
  }

  async function handleFollowPerson(person) {
    if (person.isLive) {
      try {
        await socialService.toggleFollow(person.id);
        await loadNetworkData();
      } catch (err) {
        setMentorFeedback(err.message);
      }
      return;
    }
    toggleFollow(person.id);
  }

  async function handleRespondLiveConnection(req, action) {
    if (req.isLive) {
      try {
        await socialService.respondConnection(req.connection_id, action);
        await loadNetworkData();
      } catch (err) {
        setMentorFeedback(err.message);
      }
      return;
    }
    if (action === "accept") toggleConnect(req.id);
    respondToRequest(req.id);
  }

  async function handleSendMentorshipRequest(e) {
    e.preventDefault();
    if (!mentorModal) return;
    try {
      await professionalApi.requestMentorship(currentUser.user_id, {
        mentor_id: mentorModal.user_id,
        topic: mentorTopic,
        message: mentorMsg || "Looking forward to your mentorship guidance.",
      });
      setMentorFeedback(`Mentorship request sent to ${mentorModal.full_name} (saved to SQLite).`);
      setMentorModal(null);
      setMentorMsg("");
      setTimeout(() => setMentorFeedback(""), 4000);
    } catch (err) {
      setMentorFeedback(`Could not send request: ${err.message}`);
    }
  }

  const mappedLivePeople = livePeople.map((p) => {
    const uiRole = p.role === "professional" ? "Professional" : "Student";
    const initials = (p.full_name || "CM")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
    return {
      id: p.user_id,
      isLive: true,
      name: p.full_name,
      initials: initials || "CM",
      avatarColor: uiRole === "Professional" ? "#1E40AF" : "#0A66C2",
      role: uiRole,
      headline: p.headline,
      rank: `TOTAL POINTS: ${Number(p.total_points || 0).toLocaleString()} · RANK: ${p.rank ? `#${p.rank}` : "Unranked"}`,
      skills: [],
      connectionStatus: p.connection_status,
      isFollowing: p.is_following,
    };
  });

  const mappedLiveRequests = (liveConnections.incoming || []).map((r) => ({
    id: r.user_id,
    connection_id: r.connection_id,
    isLive: true,
    name: r.full_name,
    initials: (r.full_name || "CM").slice(0, 2).toUpperCase(),
    avatarColor: "#0A66C2",
    headline: r.headline,
    rank: `TOTAL POINTS: ${Number(r.total_points || 0).toLocaleString()}`,
    mutualText: r.role === "professional" ? "Industry Professional" : "Student",
  }));

  const activeRequests =
    mappedLiveRequests.length > 0
      ? mappedLiveRequests
      : CONNECTION_REQUESTS.filter((r) => pendingRequestIds.includes(r.id));

  const peopleSource = mappedLivePeople.length > 0 ? mappedLivePeople : NETWORK_PEOPLE;

  const filteredPeople = peopleSource.filter((person) => {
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
    const isConnected = person.isLive
      ? person.connectionStatus === "connected"
      : connectedIds.includes(person.id);
    const isPending = person.isLive && person.connectionStatus === "outgoing_pending";
    const isFollowing = person.isLive
      ? Boolean(person.isFollowing)
      : followingIds.includes(person.id);
    const profilePath = person.role === "Professional" ? "/professional" : `/students/${person.id}`;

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
            disabled={isConnected || isPending}
            onClick={() => handleConnectPerson(person)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded border py-1.5 text-xs font-semibold ${
              isConnected || isPending
                ? "border-[#D9DDE3] bg-[#F3F2EF] text-[#666666]"
                : "border-[#0A66C2] bg-white text-[#0A66C2] hover:bg-[#E8F3FF]"
            }`}
          >
            {isConnected ? <Check className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
            {isConnected ? "Connected" : isPending ? "Pending" : "Connect"}
          </button>

          <button
            type="button"
            onClick={() => handleFollowPerson(person)}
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
                    onClick={() => handleRespondLiveConnection(req, "reject")}
                    className="rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#666666] hover:bg-[#F3F2EF]"
                  >
                    Ignore
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRespondLiveConnection(req, "accept")}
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

      {/* Live Mentors (Professionals from Backend) */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#191919]">
              Discover Mentors (Verified Professionals)
            </h2>
            <p className="text-xs text-[#666666]">
              Send mentorship requests directly to Professionals stored in SQLite (`/api/v1/professional/mentorships`).
            </p>
          </div>
        </div>

        {mentorFeedback && (
          <div className="mt-3 rounded border border-[#D9DDE3] bg-[#E8F3FF] px-3 py-2 text-xs font-medium text-[#0A66C2]">
            {mentorFeedback}
          </div>
        )}

        {mentorsLoading ? (
          <p className="mt-3 text-xs text-[#666666]">Loading mentors...</p>
        ) : mentors.length === 0 ? (
          <p className="mt-3 text-xs text-[#666666]">No mentors available yet.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mentors.map((mentor) => (
              <div key={mentor.user_id} className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 text-xs">
                <div className="font-semibold text-[#191919]">{mentor.full_name}</div>
                <div className="text-[#666666]">
                  {[mentor.current_designation, mentor.company || mentor.current_company]
                    .filter(Boolean)
                    .join(" at ") || mentor.headline}
                </div>
                <div className="mt-1 text-[11px] text-[#0A66C2]">
                  {mentor.location || "Remote"}
                </div>
                <button
                  type="button"
                  onClick={() => setMentorModal(mentor)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded bg-[#0A66C2] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#004182]"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Request Mentorship
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Suggested Students */}
      {students.length > 0 && (
        <section>
          <h2 className="mb-3 text-base font-semibold text-[#191919]">Suggested Students</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {students.map(renderPersonCard)}
          </div>
        </section>
      )}

      <Modal
        open={Boolean(mentorModal)}
        onClose={() => setMentorModal(null)}
        title={`Request Mentorship — ${mentorModal?.full_name || ""}`}
      >
        <form onSubmit={handleSendMentorshipRequest} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-[#191919]">Topic</label>
            <input
              required
              value={mentorTopic}
              onChange={(e) => setMentorTopic(e.target.value)}
              className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-medium text-[#191919]">Message</label>
            <textarea
              required
              rows={3}
              value={mentorMsg}
              onChange={(e) => setMentorMsg(e.target.value)}
              placeholder="Share what you'd like guidance on..."
              className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMentorModal(null)} className="rounded border border-[#D9DDE3] px-3 py-1.5">
              Cancel
            </button>
            <button type="submit" className="rounded bg-[#0A66C2] px-4 py-1.5 font-semibold text-white">
              Send Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
