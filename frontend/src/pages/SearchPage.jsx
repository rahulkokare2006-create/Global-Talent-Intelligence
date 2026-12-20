import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { PEER_STUDENTS } from "../data/scoring";

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const { projects, studentAchievements, studentProfile } = useAuth();
  const [query, setQuery] = useState(searchParams.get("q") || "");

  const q = query.trim().toLowerCase();

  const matchingStudents = PEER_STUDENTS.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.headline.toLowerCase().includes(q) ||
      s.verifiedSkills.some((sk) => sk.toLowerCase().includes(q))
  );

  const matchingSkills = studentProfile.skills.filter(
    (sk) => !q || sk.name.toLowerCase().includes(q)
  );

  const matchingProjects = projects.filter(
    (p) =>
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      (p.technologies || []).some((t) => t.toLowerCase().includes(q))
  );

  const matchingAchievements = studentAchievements.filter(
    (a) =>
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q)
  );

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <h1 className="text-xl font-semibold text-[#191919]">
          Search Students, Skills, Projects & Achievements
        </h1>
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a student name, Python, SQL, QueryTrace, Hackathon..."
            className="h-10 w-full rounded border border-[#D9DDE3] pl-9 pr-3 text-sm text-[#191919] focus:border-[#0A66C2] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Students */}
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#191919]">
            Students ({matchingStudents.length})
          </h2>
          <div className="mt-3 space-y-2.5">
            {matchingStudents.map((stu, idx) => (
              <Link
                key={stu.id}
                to={`/students/${stu.id}`}
                className="flex items-center justify-between rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 hover:border-[#0A66C2]"
              >
                <div>
                  <div className="text-xs font-semibold text-[#191919]">{stu.name}</div>
                  <div className="text-[11px] text-[#666666]">{stu.headline}</div>
                </div>
                <span className="shrink-0 rounded bg-[#E8F3FF] px-2 py-1 text-[11px] font-semibold text-[#0A66C2]">
                  {stu.totalPoints.toLocaleString()} pts · #{idx + 1}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Skills */}
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#191919]">
            Skills ({matchingSkills.length})
          </h2>
          <div className="mt-3 space-y-2 text-xs">
            {matchingSkills.map((sk) => (
              <div key={sk.name} className="flex items-center justify-between rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3">
                <span className="font-medium text-[#191919]">{sk.name}</span>
                <span className={sk.verified ? "font-semibold text-[#188038]" : "text-[#B7791F]"}>
                  {sk.verified ? `Verified Lvl ${sk.verifiedLevel}` : "Unverified"}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Projects */}
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#191919]">
            Projects ({matchingProjects.length})
          </h2>
          <div className="mt-3 space-y-2 text-xs">
            {matchingProjects.map((p) => (
              <Link key={p.id} to="/projects" className="block rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 hover:border-[#0A66C2]">
                <div className="font-semibold text-[#191919]">{p.title}</div>
                <div className="mt-0.5 text-[#666666]">{p.description}</div>
              </Link>
            ))}
          </div>
        </section>

        {/* Achievements */}
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#191919]">
            Achievements ({matchingAchievements.length})
          </h2>
          <div className="mt-3 space-y-2 text-xs">
            {matchingAchievements.map((a) => (
              <Link key={a.id} to="/achievements" className="block rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 hover:border-[#0A66C2]">
                <div className="font-semibold text-[#191919]">{a.title}</div>
                <div className="mt-0.5 text-[#666666]">{a.category} · {a.status}</div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
