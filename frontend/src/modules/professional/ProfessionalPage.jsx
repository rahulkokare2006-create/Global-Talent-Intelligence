import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../api/client";
import { Banner, Toast } from "./components/ui";
import { CertificationsView, EducationView, ExperienceView, SkillsView } from "./pages/CareerViews";
import DashboardView from "./pages/DashboardView";
import { MentorshipHistoryView, MentorshipRequestsView } from "./pages/MentorshipViews";
import { LeaderboardView, PointsView } from "./pages/PointsLeaderboardViews";
import { PortfolioView, ResumeView } from "./pages/PortfolioResumeViews";
import { EditProfileView, ProfileView } from "./pages/ProfileView";
import { BrowseStudentsView, ReferralsView, StudentDetailView } from "./pages/TalentViews";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { id: "dashboard", label: "Dashboard" },
      { id: "profile", label: "Professional Profile" },
      { id: "edit-profile", label: "Edit Profile" },
    ],
  },
  {
    label: "Career & Credentials",
    items: [
      { id: "experience", label: "Experience" },
      { id: "education", label: "Education" },
      { id: "certifications", label: "Certifications" },
      { id: "skills", label: "Skills" },
      { id: "portfolio", label: "Portfolio" },
      { id: "resumes", label: "Resumes" },
    ],
  },
  {
    label: "Talent & Impact",
    items: [
      { id: "students", label: "Browse Students" },
      { id: "student-detail", label: "Student Profile" },
      { id: "referrals", label: "Referrals" },
    ],
  },
  {
    label: "Mentorship & Points",
    items: [
      { id: "mentorship-requests", label: "Mentorship Requests" },
      { id: "mentorship-history", label: "Mentorship History" },
      { id: "points", label: "Professional Points" },
      { id: "leaderboard", label: "Leaderboard" },
    ],
  },
];

/**
 * Developer 3 Workspace: Complete Professional Module.
 */
export default function ProfessionalPage({ activeUser: activeUserProp }) {
  const [page, setPage] = useState("dashboard");
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [publicProfileUserId, setPublicProfileUserId] = useState(null);
  const [referStudentId, setReferStudentId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [health, setHealth] = useState(null);
  const [loadingUsers, setLoadingUsers] = useState(!activeUserProp);

  useEffect(() => {
    if (activeUserProp?.user_id) {
      setLoadingUsers(false);
      return;
    }
    let cancelled = false;
    setLoadingUsers(true);
    Promise.all([
      apiRequest("/health")
        .then((res) => (!cancelled ? setHealth(res.data) : null))
        .catch(() => (!cancelled ? setHealth({ status: "offline" }) : null)),
      apiRequest("/api/v1/users")
        .then((res) => {
          if (cancelled) return;
          const list = res.data || [];
          setUsers(list);
          if (list.length > 0) {
            setSelectedUserId((prev) => prev || list[0].user_id);
          }
        })
        .catch(() => {
          if (!cancelled) setUsers([]);
        }),
    ]).finally(() => {
      if (!cancelled) setLoadingUsers(false);
    });
    return () => {
      cancelled = true;
    };
  }, [activeUserProp?.user_id]);

  const activeUser = activeUserProp || users.find((u) => u.user_id === selectedUserId) || null;

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const bumpRefresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  if (loadingUsers) {
    return (
      <div className="min-h-screen bg-slate-950 px-6 py-10 text-slate-300">
        <div className="mx-auto max-w-6xl text-sm">Loading Professional Module...</div>
      </div>
    );
  }

  if (!activeUser?.user_id) {
    return (
      <div className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100">
        <div className="mx-auto max-w-4xl">
          <Banner tone="amber" title="Backend offline or no users found">
            Start the FastAPI backend on port 8000 (<code>uvicorn backend.main:app --reload --port 8000</code>) and refresh this page to connect to the shared SQLite users table.
          </Banner>
        </div>
      </div>
    );
  }

  function renderPage() {
    switch (page) {
      case "dashboard":
        return <DashboardView activeUser={activeUser} navigate={setPage} refreshKey={refreshKey} />;
      case "profile":
        return <ProfileView activeUser={activeUser} targetUserId={activeUser.user_id} navigate={setPage} notify={notify} />;
      case "public-profile":
        return <ProfileView activeUser={activeUser} targetUserId={publicProfileUserId} navigate={setPage} notify={notify} />;
      case "edit-profile":
        return <EditProfileView activeUser={activeUser} navigate={setPage} notify={notify} onSaved={bumpRefresh} />;
      case "experience":
        return <ExperienceView activeUser={activeUser} notify={notify} onChanged={bumpRefresh} />;
      case "education":
        return <EducationView activeUser={activeUser} notify={notify} onChanged={bumpRefresh} />;
      case "certifications":
        return <CertificationsView activeUser={activeUser} notify={notify} onChanged={bumpRefresh} />;
      case "skills":
        return <SkillsView activeUser={activeUser} notify={notify} onChanged={bumpRefresh} />;
      case "portfolio":
        return <PortfolioView activeUser={activeUser} notify={notify} onChanged={bumpRefresh} />;
      case "resumes":
        return <ResumeView activeUser={activeUser} notify={notify} onChanged={bumpRefresh} />;
      case "students":
        return (
          <BrowseStudentsView
            navigate={setPage}
            onSelectStudent={(id) => setSelectedStudentId(id)}
          />
        );
      case "student-detail":
        return (
          <StudentDetailView
            studentId={selectedStudentId}
            activeUser={activeUser}
            navigate={setPage}
            onReferStudent={(id) => setReferStudentId(id)}
          />
        );
      case "referrals":
        return (
          <ReferralsView
            activeUser={activeUser}
            preselectedStudentId={referStudentId}
            notify={notify}
            onChanged={bumpRefresh}
          />
        );
      case "mentorship-requests":
        return <MentorshipRequestsView activeUser={activeUser} notify={notify} onChanged={bumpRefresh} />;
      case "mentorship-history":
        return <MentorshipHistoryView activeUser={activeUser} />;
      case "points":
        return <PointsView activeUser={activeUser} />;
      case "leaderboard":
        return (
          <LeaderboardView
            navigate={setPage}
            onViewProfile={(id) => setPublicProfileUserId(id)}
          />
        );
      default:
        return <DashboardView activeUser={activeUser} navigate={setPage} refreshKey={refreshKey} />;
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-6 text-slate-100 sm:px-6 lg:py-8">
      <div className="mx-auto max-w-7xl space-y-5">
        {!activeUserProp && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-white">Professional Module (Developer 3)</p>
              <p className="text-xs text-slate-400">
                Connected live to FastAPI <code>/api/v1/professional</code> & shared SQLite database
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    health?.status === "healthy" ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span className="text-slate-300">
                  Backend: {health?.status === "healthy" ? "Online" : "Offline"}
                </span>
              </div>
              <select
                aria-label="Acting platform user"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
              >
                {users.map((u) => (
                  <option key={u.user_id} value={u.user_id}>
                    {u.full_name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          {/* Sidebar navigation */}
          <aside className="h-fit rounded-2xl border border-slate-800 bg-slate-900/75 p-4 lg:sticky lg:top-6">
            <div className="mb-4 border-b border-slate-800 pb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Developer 3 · Professional
              </p>
              <p className="mt-1 truncate text-sm font-medium text-white">{activeUser.full_name}</p>
              <p className="truncate text-xs text-slate-400">{activeUser.role}</p>
            </div>

            <nav className="flex gap-4 overflow-x-auto pb-2 lg:block lg:space-y-4 lg:overflow-visible lg:pb-0">
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="min-w-fit">
                  <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {group.label}
                  </p>
                  <div className="flex gap-1 lg:flex-col">
                    {group.items.map((item) => {
                      const isActive =
                        page === item.id || (page === "public-profile" && item.id === "leaderboard");
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setPage(item.id)}
                          className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                            isActive
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "text-slate-300 hover:bg-slate-800 hover:text-white"
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>

          {/* Main workspace view */}
          <section className="min-w-0">{renderPage()}</section>
        </div>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
