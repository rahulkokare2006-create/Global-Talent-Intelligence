import { useCallback, useEffect, useState } from "react";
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
export default function ProfessionalPage({ activeUser }) {
  const [page, setPage] = useState("dashboard");
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [publicProfileUserId, setPublicProfileUserId] = useState(null);
  const [referStudentId, setReferStudentId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const bumpRefresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  if (!activeUser?.user_id) {
    return (
      <Banner tone="amber" title="No active user selected">
        Start the FastAPI backend and select a platform user in the top header to use the Professional module.
      </Banner>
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

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
