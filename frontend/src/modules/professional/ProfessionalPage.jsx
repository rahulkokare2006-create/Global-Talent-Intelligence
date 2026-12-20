import { useCallback, useEffect, useState } from "react";
import {
  Award,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FileText,
  FolderGit2,
  GraduationCap,
  History,
  LayoutDashboard,
  MessageSquare,
  Send,
  Trophy,
  User,
  UserCheck,
  Users,
} from "lucide-react";
import { apiRequest } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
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
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "profile", label: "Professional Profile", icon: User },
      { id: "edit-profile", label: "Edit Profile", icon: Edit3 },
    ],
  },
  {
    label: "Career & Credentials",
    items: [
      { id: "experience", label: "Experience", icon: Briefcase },
      { id: "education", label: "Education", icon: GraduationCap },
      { id: "certifications", label: "Certifications", icon: Award },
      { id: "skills", label: "Skills", icon: CheckCircle2 },
      { id: "portfolio", label: "Portfolio", icon: FolderGit2 },
      { id: "resumes", label: "Resumes", icon: FileText },
    ],
  },
  {
    label: "Talent & Impact",
    items: [
      { id: "students", label: "Browse Students", icon: Users },
      { id: "student-detail", label: "Student Profile", icon: UserCheck },
      { id: "referrals", label: "Referrals", icon: Send },
    ],
  },
  {
    label: "Mentorship & Points",
    items: [
      { id: "mentorship-requests", label: "Mentorship Requests", icon: MessageSquare },
      { id: "mentorship-history", label: "Mentorship History", icon: History },
      { id: "points", label: "Professional Points", icon: ClipboardList },
      { id: "leaderboard", label: "Leaderboard", icon: Trophy },
    ],
  },
];

/**
 * Developer 3 Workspace: Complete Professional Module integrated into the
 * Credentia design system (`#F3F2EF`, `#FFFFFF`, `#0A66C2`, `#D9DDE3`).
 */
export default function ProfessionalPage({ activeUser: activeUserProp }) {
  const { currentUser } = useAuth();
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
            setSelectedUserId((prev) => {
              if (prev) return prev;
              // Match teammate AuthContext email when available, otherwise default to first user
              const match = currentUser?.email
                ? list.find((u) => u.email.toLowerCase() === currentUser.email.toLowerCase())
                : null;
              return (match || list[0]).user_id;
            });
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
  }, [activeUserProp?.user_id, currentUser?.email]);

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
      <div className="mx-auto max-w-[1128px] px-4 py-10">
        <div className="rounded-lg border border-[#D9DDE3] bg-white p-8 text-sm text-[#666666]">
          Loading Professional Module...
        </div>
      </div>
    );
  }

  if (!activeUser?.user_id) {
    return (
      <div className="mx-auto max-w-[1128px] px-4 py-8">
        <Banner tone="amber" title="Backend offline or no users found">
          Start the FastAPI backend on port 8000 (<code>uvicorn backend.main:app --reload --port 8000</code>) and refresh this page to connect to the shared SQLite users table.
        </Banner>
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
    <div className="mx-auto max-w-[1128px] space-y-4 overflow-x-hidden px-4 py-6">
      {!activeUserProp && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D9DDE3] bg-white px-5 py-3">
          <div>
            <p className="text-sm font-bold text-[#191919]">Professional Module Workspace</p>
            <p className="text-xs text-[#666666]">
              Connected live to FastAPI <code>/api/v1/professional</code> & shared SQLite database
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-full border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-1 text-xs font-medium text-[#191919]">
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.status === "healthy" ? "bg-[#188038]" : "bg-[#B7791F]"
                }`}
              />
              Backend: {health?.status === "healthy" ? "Online" : "Offline"}
            </div>
            <select
              aria-label="Acting platform user"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="rounded-md border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-medium text-[#191919] focus:border-[#0A66C2] focus:outline-none"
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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[248px_minmax(0,1fr)]">
        {/* Sidebar navigation matching Credentia card styling */}
        <aside className="min-w-0 h-fit rounded-lg border border-[#D9DDE3] bg-white p-3.5 lg:sticky lg:top-[72px]">
          <div className="mb-3 border-b border-[#D9DDE3] pb-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0A66C2]">
              Developer 3 · Professional
            </p>
            <p className="mt-1 truncate text-sm font-bold text-[#191919]">{activeUser.full_name}</p>
            <p className="truncate text-xs capitalize text-[#666666]">{activeUser.role}</p>
          </div>

          <nav className="flex gap-4 overflow-x-auto pb-2 lg:block lg:space-y-4 lg:overflow-visible lg:pb-0">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="min-w-fit">
                <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-[#666666]">
                  {group.label}
                </p>
                <div className="flex gap-1 lg:flex-col">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      page === item.id || (page === "public-profile" && item.id === "leaderboard");
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setPage(item.id)}
                        className={`flex items-center gap-2 whitespace-nowrap rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition ${
                          isActive
                            ? "bg-[#E8F3FF] text-[#0A66C2]"
                            : "text-[#191919] hover:bg-[#F3F2EF]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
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

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
