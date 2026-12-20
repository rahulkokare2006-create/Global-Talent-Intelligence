import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Award,
  Bell,
  Briefcase,
  Building2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  Home,
  MessageSquare,
  Search,
  Settings,
  Trophy,
  Users,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const STUDENT_NOTIFICATIONS = [
  {
    id: "n1",
    text: "Certificate CRD-2026-8841 verified (+100 pts awarded to your total).",
    time: "2h ago",
  },
  {
    id: "n2",
    text: "Your overall student rank moved up to #5 after GitHub & CodeChef verification.",
    time: "5h ago",
  },
  {
    id: "n3",
    text: "Priya Subramanian sent you a connection request.",
    time: "1d ago",
  },
];

const RECRUITER_NOTIFICATIONS = [
  {
    id: "rn1",
    text: "Rahul Kokare (8,500 pts · Rank #1) matches 100% of Junior Backend Engineer skills.",
    time: "1h ago",
  },
  {
    id: "rn2",
    text: "3 new verified candidate applications received for Full-Stack Product Engineer.",
    time: "4h ago",
  },
];

const MOCK_MESSAGES = [
  {
    id: "m1",
    sender: "Elena Vance · Meridian Cloud",
    preview: "Hi Aarav, we reviewed your QueryTrace project and SQL Level 3 verification.",
    time: "1h ago",
  },
  {
    id: "m2",
    sender: "Meera Deshmukh",
    preview: "Happy to review your connection pooling notes whenever you push the update.",
    time: "Yesterday",
  },
];

export default function Navbar() {
  const {
    currentUser,
    isAuthenticated,
    switchDemoRole,
    logoutMock,
    searchQuery,
    setSearchQuery,
    totalAccumulatedPoints,
    dynamicOverallRank,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isPublicLanding = location.pathname === "/" && !isAuthenticated;
  const isRecruiter = currentUser.role === "Company" || currentUser.role === "Recruiter";

  const STUDENT_NAV_ITEMS = [
    { to: "/dashboard", label: "Home", icon: Home },
    { to: "/network", label: "My Network", icon: Users },
    { to: "/jobs", label: "Jobs", icon: Briefcase },
    { to: "/assessments", label: "Assessments", icon: ClipboardCheck },
    { to: "/leaderboard", label: "Ranking", icon: Trophy },
    { to: "/points", label: "Points", icon: Award },
    { to: "/resume-builder", label: "Resume", icon: FileText },
  ];

  const RECRUITER_NAV_ITEMS = [
    { to: "/company", label: "Recruiter Home", icon: Building2 },
    { to: "/company?tab=discover", label: "Discover Students", icon: Search },
    { to: "/company?tab=jobs", label: "Job Openings", icon: Briefcase },
    { to: "/company?tab=saved", label: "Shortlisted", icon: Users },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  const navItems = isRecruiter ? RECRUITER_NAV_ITEMS : STUDENT_NAV_ITEMS;
  const notifications = isRecruiter ? RECRUITER_NOTIFICATIONS : STUDENT_NOTIFICATIONS;

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(isRecruiter ? `/company?tab=discover&q=${encodeURIComponent(searchQuery)}` : `/search?q=${encodeURIComponent(searchQuery)}`);
    setOpenMenu(null);
  }

  function toggleMenu(name) {
    setOpenMenu((prev) => (prev === name ? null : name));
  }

  if (isPublicLanding) {
    return (
      <header className="sticky top-0 z-40 border-b border-[#D9DDE3] bg-white print:hidden">
        <div className="mx-auto flex h-14 max-w-[1128px] items-center justify-between gap-4 px-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="flex h-7 w-7 items-center justify-center rounded bg-[#0A66C2] text-sm font-bold text-white">
              C
            </div>
            <span className="text-[17px] font-bold tracking-tight text-[#191919]">
              Credentia
            </span>
          </Link>

          <nav className="hidden items-center gap-5 text-xs font-medium text-[#666666] md:flex">
            <a href="#top" className="hover:text-[#0A66C2]">Home</a>
            <a href="#how-it-works" className="hover:text-[#0A66C2]">How It Works</a>
            <a href="#for-students" className="hover:text-[#0A66C2]">For Students</a>
            <a href="#for-professionals" className="hover:text-[#0A66C2]">For Professionals</a>
            <a href="#for-companies" className="hover:text-[#0A66C2]">For Companies</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded border border-[#D9DDE3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="rounded bg-[#0A66C2] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9DDE3] bg-white print:hidden">
      <div className="mx-auto flex h-14 max-w-[1128px] items-center justify-between gap-3 px-4">
        <div className="flex items-center gap-2">
          <Link to="/" className="flex items-center gap-2 shrink-0" onClick={() => setOpenMenu(null)}>
            <div className="flex h-7 w-7 items-center justify-center rounded bg-[#0A66C2] text-sm font-bold text-white">
              C
            </div>
            <span className="text-[17px] font-bold tracking-tight text-[#191919]">
              Credentia
            </span>
          </Link>
          <span className="hidden rounded bg-[#E8F3FF] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#0A66C2] sm:inline-block">
            {isRecruiter ? "Recruiter" : currentUser.role}
          </span>
        </div>

        {/* Role-Separated Centre Navigation */}
        <nav className="hidden items-center gap-0.5 md:flex" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpenMenu(null)}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center border-b-2 px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                    isActive
                      ? "border-[#0A66C2] text-[#0A66C2]"
                      : "border-transparent text-[#666666] hover:text-[#191919]"
                  }`
                }
              >
                <Icon className="h-[17px] w-[17px]" strokeWidth={1.8} />
                <span className="mt-0.5 whitespace-nowrap">{item.label}</span>
              </NavLink>
            );
          })}

          {!isRecruiter && (
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleMenu("tools")}
                className="flex flex-col items-center justify-center border-b-2 border-transparent px-2.5 py-1.5 text-[11px] font-medium text-[#666666] hover:text-[#191919]"
              >
                <ChevronDown className="h-[17px] w-[17px]" strokeWidth={1.8} />
                <span className="mt-0.5 whitespace-nowrap">More</span>
              </button>

              {openMenu === "tools" && (
                <div className="absolute left-0 mt-1.5 w-60 rounded-md border border-[#D9DDE3] bg-white p-1.5 text-xs shadow-sm">
                  <Link to="/achievements" onClick={() => setOpenMenu(null)} className="block rounded px-3 py-2 text-[#191919] hover:bg-[#F3F2EF]">
                    My Achievements
                  </Link>
                  <Link to="/certificates" onClick={() => setOpenMenu(null)} className="block rounded px-3 py-2 text-[#191919] hover:bg-[#F3F2EF]">
                    My Certificates & Courses
                  </Link>
                  <Link to="/projects" onClick={() => setOpenMenu(null)} className="block rounded px-3 py-2 text-[#191919] hover:bg-[#F3F2EF]">
                    My Projects
                  </Link>
                  <Link to="/platforms" onClick={() => setOpenMenu(null)} className="block rounded px-3 py-2 text-[#191919] hover:bg-[#F3F2EF]">
                    GitHub, CodeChef & LinkedIn
                  </Link>
                  <Link to="/evidence" onClick={() => setOpenMenu(null)} className="block rounded px-3 py-2 text-[#191919] hover:bg-[#F3F2EF]">
                    My Evidence Centre
                  </Link>
                  <Link to="/credentials" onClick={() => setOpenMenu(null)} className="block rounded px-3 py-2 text-[#191919] hover:bg-[#F3F2EF]">
                    My Digital Credentials
                  </Link>
                  <Link to="/points" onClick={() => setOpenMenu(null)} className="block rounded px-3 py-2 font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]">
                    Points History ({totalAccumulatedPoints.toLocaleString()} pts)
                  </Link>
                  <Link to="/roadmap" onClick={() => setOpenMenu(null)} className="block rounded px-3 py-2 text-[#191919] hover:bg-[#F3F2EF]">
                    Career Roadmap
                  </Link>
                </div>
              )}
            </div>
          )}
        </nav>

        {/* RIGHT: Search, Notifications, Messages, Profile */}
        <div className="flex items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="relative hidden lg:block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRecruiter ? "Search candidates, skills..." : "Search students, skills, projects..."}
              aria-label="Global search"
              className="h-8 w-44 rounded border border-[#D9DDE3] bg-[#F3F2EF] pl-8 pr-3 text-xs text-[#191919] placeholder-[#666666] focus:border-[#0A66C2] focus:bg-white focus:outline-none"
            />
          </form>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("notifications")}
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded text-[#666666] hover:bg-[#F3F2EF] hover:text-[#191919]"
            >
              <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#0A66C2]" />
            </button>

            {openMenu === "notifications" && (
              <div className="absolute right-0 mt-1.5 w-80 rounded-md border border-[#D9DDE3] bg-white p-3 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
                  <span className="text-xs font-semibold text-[#191919]">Notifications</span>
                  <span className="text-[11px] text-[#0A66C2]">{notifications.length} recent</span>
                </div>
                <div className="mt-2 divide-y divide-[#F3F2EF]">
                  {notifications.map((item) => (
                    <div key={item.id} className="py-2">
                      <p className="text-xs text-[#191919]">{item.text}</p>
                      <span className="text-[11px] text-[#666666]">{item.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Messages */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("messages")}
              aria-label="Messages"
              className="flex h-9 w-9 items-center justify-center rounded text-[#666666] hover:bg-[#F3F2EF] hover:text-[#191919]"
            >
              <MessageSquare className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </button>

            {openMenu === "messages" && (
              <div className="absolute right-0 mt-1.5 w-80 rounded-md border border-[#D9DDE3] bg-white p-3 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
                  <span className="text-xs font-semibold text-[#191919]">Messages</span>
                  <span className="text-[11px] text-[#666666]">Inbox</span>
                </div>
                <div className="mt-2 divide-y divide-[#F3F2EF]">
                  {MOCK_MESSAGES.map((msg) => (
                    <div key={msg.id} className="py-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#191919]">{msg.sender}</span>
                        <span className="text-[11px] text-[#666666]">{msg.time}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#666666]">{msg.preview}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu("profile")}
              className="flex items-center gap-1.5 rounded border border-transparent px-1.5 py-1 hover:bg-[#F3F2EF]"
            >
              <div
                className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white"
                style={{ backgroundColor: currentUser.avatarColor }}
              >
                {currentUser.initials}
              </div>
              <div className="hidden text-left sm:block">
                <div className="text-xs font-medium leading-none text-[#191919]">
                  {currentUser.name.split(" ")[0]}
                </div>
                <div className="mt-0.5 text-[10px] leading-none text-[#0A66C2]">
                  {isRecruiter
                    ? "Recruiter"
                    : `${totalAccumulatedPoints.toLocaleString()} pts · #${dynamicOverallRank}`}
                </div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-[#666666]" />
            </button>

            {openMenu === "profile" && (
              <div className="absolute right-0 mt-1.5 w-64 rounded-md border border-[#D9DDE3] bg-white p-2 shadow-sm">
                <div className="border-b border-[#D9DDE3] px-2 pb-2.5 pt-1">
                  <div className="text-sm font-semibold text-[#191919]">{currentUser.name}</div>
                  <div className="text-xs text-[#666666]">{currentUser.headline}</div>
                  {!isRecruiter && (
                    <div className="mt-1 text-[11px] font-semibold text-[#0A66C2]">
                      TOTAL POINTS: {totalAccumulatedPoints.toLocaleString()} · RANK: #{dynamicOverallRank}
                    </div>
                  )}
                </div>

                <div className="py-1.5 text-xs">
                  {!isRecruiter ? (
                    <>
                      <Link to="/profile" onClick={() => setOpenMenu(null)} className="block rounded px-2 py-1.5 text-[#191919] hover:bg-[#F3F2EF]">
                        My Profile
                      </Link>
                      <Link to="/points" onClick={() => setOpenMenu(null)} className="block rounded px-2 py-1.5 text-[#191919] hover:bg-[#F3F2EF]">
                        Points History
                      </Link>
                      <Link to="/achievements" onClick={() => setOpenMenu(null)} className="block rounded px-2 py-1.5 text-[#191919] hover:bg-[#F3F2EF]">
                        My Achievements
                      </Link>
                      <Link to="/professional" onClick={() => setOpenMenu(null)} className="block rounded px-2 py-1.5 font-medium text-[#0A66C2] hover:bg-[#E8F3FF]">
                        Professional Workspace
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link to="/company" onClick={() => setOpenMenu(null)} className="block rounded px-2 py-1.5 text-[#191919] hover:bg-[#F3F2EF]">
                        Recruiter Dashboard
                      </Link>
                      <Link to="/company?tab=profile" onClick={() => setOpenMenu(null)} className="block rounded px-2 py-1.5 text-[#191919] hover:bg-[#F3F2EF]">
                        Recruiter Profile
                      </Link>
                    </>
                  )}
                  <Link to="/settings" onClick={() => setOpenMenu(null)} className="block rounded px-2 py-1.5 text-[#191919] hover:bg-[#F3F2EF]">
                    Settings
                  </Link>
                </div>

                <div className="border-t border-[#D9DDE3] px-2 py-2">
                  <div className="mb-1.5 text-[11px] font-medium text-[#666666]">
                    Switch Role (Demo)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {["Student", "Recruiter"].map((role) => {
                      const active =
                        (role === "Student" && !isRecruiter) ||
                        (role === "Recruiter" && isRecruiter);
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => {
                            switchDemoRole(role);
                            setOpenMenu(null);
                            navigate(role === "Recruiter" ? "/company" : "/dashboard");
                          }}
                          className={`rounded border px-2 py-1 text-[11px] font-medium ${
                            active
                              ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                              : "border-[#D9DDE3] bg-white text-[#666666] hover:bg-[#F3F2EF]"
                          }`}
                        >
                          {role}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-[#D9DDE3] pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      logoutMock();
                      setOpenMenu(null);
                      navigate("/");
                    }}
                    className="w-full rounded px-2 py-1.5 text-left text-[#666666] hover:bg-[#F3F2EF] hover:text-[#191919]"
                  >
                    Sign out to Landing Page
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded text-[#666666] hover:bg-[#F3F2EF] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#D9DDE3] bg-white px-4 py-3 md:hidden">
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded border border-[#D9DDE3] bg-white px-3 py-2 font-medium text-[#191919]"
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
