import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  Briefcase,
  ChevronDown,
  ClipboardCheck,
  Home,
  MessageSquare,
  Search,
  Trophy,
  Users,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Home", icon: Home },
  { to: "/network", label: "My Network", icon: Users },
  { to: "/jobs", label: "Jobs", icon: Briefcase },
  { to: "/assessments", label: "Skill Assessment", icon: ClipboardCheck },
  { to: "/leaderboard", label: "Leaderboard", icon: Trophy },
];

const MOCK_NOTIFICATIONS = [
  {
    id: "n1",
    text: "Your SQL & Relational Modeling credential (CRD-2026-8841) is active and verified.",
    time: "2h ago",
  },
  {
    id: "n2",
    text: "Meridian Cloud Systems posted Junior Backend Engineer (92% skill match).",
    time: "5h ago",
  },
  {
    id: "n3",
    text: "Priya Subramanian sent you a connection request.",
    time: "1d ago",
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
  const { currentUser, isAuthenticated, switchDemoRole, logoutMock, searchQuery, setSearchQuery } =
    useAuth();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate("/jobs");
    setOpenMenu(null);
  }

  function toggleMenu(name) {
    setOpenMenu((prev) => (prev === name ? null : name));
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9DDE3] bg-white">
      <div className="mx-auto flex h-14 max-w-[1128px] items-center justify-between gap-3 px-4">
        {/* LEFT: Credentia Logo & Wordmark */}
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 shrink-0" onClick={() => setOpenMenu(null)}>
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect width="28" height="28" rx="5" fill="#0A66C2" />
              <path
                d="M18.5 10.2C17.4 9.1 15.9 8.5 14.2 8.5C10.8 8.5 8.2 11 8.2 14C8.2 17 10.8 19.5 14.2 19.5C15.9 19.5 17.4 18.9 18.5 17.8"
                stroke="white"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
              <path
                d="M13.5 14L15.4 15.9L19.8 11.4"
                stroke="#E8F3FF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-[17px] font-bold tracking-tight text-[#191919]">
              Credentia
            </span>
          </Link>
        </div>

        {/* CENTRE: Main Navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpenMenu(null)}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center border-b-2 px-3 py-1.5 text-[11px] font-medium transition-colors ${
                    isActive
                      ? "border-[#0A66C2] text-[#0A66C2]"
                      : "border-transparent text-[#666666] hover:text-[#191919]"
                  }`
                }
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                <span className="mt-0.5 whitespace-nowrap">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* RIGHT: Search, Notifications, Messages, Profile */}
        <div className="flex items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="relative hidden lg:block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills, jobs, people..."
              aria-label="Global search"
              className="h-8 w-52 rounded border border-[#D9DDE3] bg-[#F3F2EF] pl-8 pr-3 text-xs text-[#191919] placeholder-[#666666] focus:border-[#0A66C2] focus:bg-white focus:outline-none"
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
                  <span className="text-[11px] text-[#0A66C2]">3 recent</span>
                </div>
                <div className="mt-2 divide-y divide-[#F3F2EF]">
                  {MOCK_NOTIFICATIONS.map((item) => (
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
          {isAuthenticated ? (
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
                  <div className="mt-0.5 text-[10px] leading-none text-[#666666]">
                    {currentUser.role}
                  </div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-[#666666]" />
              </button>

              {openMenu === "profile" && (
                <div className="absolute right-0 mt-1.5 w-64 rounded-md border border-[#D9DDE3] bg-white p-2 shadow-sm">
                  <div className="border-b border-[#D9DDE3] px-2 pb-2.5 pt-1">
                    <div className="text-sm font-semibold text-[#191919]">{currentUser.name}</div>
                    <div className="text-xs text-[#666666]">{currentUser.headline}</div>
                  </div>

                  <div className="py-1.5 text-xs">
                    <Link
                      to="/profile"
                      onClick={() => setOpenMenu(null)}
                      className="block rounded px-2 py-1.5 text-[#191919] hover:bg-[#F3F2EF]"
                    >
                      Student Profile
                    </Link>
                    <Link
                      to="/profile/professional"
                      onClick={() => setOpenMenu(null)}
                      className="block rounded px-2 py-1.5 text-[#191919] hover:bg-[#F3F2EF]"
                    >
                      Professional Profile
                    </Link>
                    <Link
                      to="/professional"
                      onClick={() => setOpenMenu(null)}
                      className="block rounded px-2 py-1.5 font-medium text-[#0A66C2] hover:bg-[#E8F3FF]"
                    >
                      Professional Workspace (Live)
                    </Link>
                    <Link
                      to="/credentials"
                      onClick={() => setOpenMenu(null)}
                      className="block rounded px-2 py-1.5 text-[#191919] hover:bg-[#F3F2EF]"
                    >
                      Digital Credentials
                    </Link>
                    <Link
                      to="/roadmap"
                      onClick={() => setOpenMenu(null)}
                      className="block rounded px-2 py-1.5 text-[#191919] hover:bg-[#F3F2EF]"
                    >
                      Career Roadmap
                    </Link>
                    <Link
                      to="/company"
                      onClick={() => setOpenMenu(null)}
                      className="block rounded px-2 py-1.5 text-[#191919] hover:bg-[#F3F2EF]"
                    >
                      Company Dashboard
                    </Link>
                  </div>

                  <div className="border-t border-[#D9DDE3] px-2 py-2">
                    <div className="mb-1.5 text-[11px] font-medium text-[#666666]">
                      Demo Role View
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {["Student", "Professional", "Company"].map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => {
                            switchDemoRole(role);
                            setOpenMenu(null);
                            navigate(
                              role === "Company"
                                ? "/company"
                                : role === "Professional"
                                  ? "/profile/professional"
                                  : "/dashboard"
                            );
                          }}
                          className={`rounded border px-1.5 py-1 text-[11px] font-medium ${
                            currentUser.role === role
                              ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                              : "border-[#D9DDE3] bg-white text-[#666666] hover:bg-[#F3F2EF]"
                          }`}
                        >
                          {role}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-[#D9DDE3] pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        logoutMock();
                        setOpenMenu(null);
                        navigate("/login");
                      }}
                      className="w-full rounded px-2 py-1.5 text-left text-[#666666] hover:bg-[#F3F2EF] hover:text-[#191919]"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded border border-[#0A66C2] px-3 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
            >
              Sign in
            </Link>
          )}

          {/* Mobile Nav Toggle */}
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

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#D9DDE3] bg-white px-4 py-3 md:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-3">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills, jobs, people..."
              className="h-9 w-full rounded border border-[#D9DDE3] bg-[#F3F2EF] px-3 text-xs text-[#191919]"
            />
          </form>
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded border px-3 py-2 text-xs font-medium ${
                      isActive
                        ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                        : "border-[#D9DDE3] bg-white text-[#191919]"
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
