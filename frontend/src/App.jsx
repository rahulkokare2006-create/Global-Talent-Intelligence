import { useEffect, useState } from "react";
import { apiRequest } from "./api/client";
import AssessmentPage from "./modules/assessment/AssessmentPage";
import ProfessionalPage from "./modules/professional/ProfessionalPage";
import RankingPage from "./modules/ranking/RankingPage";
import RecruitmentPage from "./modules/recruitment/RecruitmentPage";

const MODULES = [
  { id: "assessment", label: "Assessment", owner: "Dev 1", Component: AssessmentPage },
  { id: "ranking", label: "Ranking", owner: "Dev 2", Component: RankingPage },
  { id: "professional", label: "Professional", owner: "Dev 3", Component: ProfessionalPage },
  { id: "recruitment", label: "Recruitment", owner: "Dev 4", Component: RecruitmentPage },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("assessment");
  const [health, setHealth] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");

  useEffect(() => {
    apiRequest("/health")
      .then((res) => setHealth(res.data))
      .catch(() => setHealth({ status: "offline" }));

    apiRequest("/api/v1/users")
      .then((res) => {
        const list = res.data || [];
        setUsers(list);
        if (list.length > 0) {
          setSelectedUserId(list[0].user_id);
        }
      })
      .catch(() => setUsers([]));
  }, []);

  const activeUser = users.find((u) => u.user_id === selectedUserId) || null;
  const activeModule = MODULES.find((m) => m.id === activeTab) || MODULES[0];
  const ActiveComponent = activeModule.Component;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-white">
              Global Talent Intelligence
            </h1>
            <p className="text-xs text-slate-400">
              Modular React + FastAPI + Shared SQLite Platform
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
              aria-label="Active test user"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              {users.length === 0 ? (
                <option value="">No backend users loaded</option>
              ) : (
                users.map((user) => (
                  <option key={user.user_id} value={user.user_id}>
                    {user.full_name} ({user.role})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <nav className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-6 pb-3">
          {MODULES.map((mod) => {
            const isActive = mod.id === activeTab;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveTab(mod.id)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-indigo-600 text-white shadow"
                    : "bg-slate-950/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                {mod.label}
                <span className="ml-2 text-xs opacity-75">({mod.owner})</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <ActiveComponent activeUser={activeUser} />
      </main>
    </div>
  );
}
