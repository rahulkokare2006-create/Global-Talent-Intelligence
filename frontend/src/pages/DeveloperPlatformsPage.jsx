import { useState } from "react";
import { Code2, ExternalLink, GitBranch, Info, Link2, RefreshCw, Terminal, Trophy } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { studentService } from "../api/services";

const PLATFORM_ICONS = {
  github: GitBranch,
  leetcode: Code2,
  codechef: Terminal,
  hackerrank: Trophy,
};

export default function DeveloperPlatformsPage() {
  const { platforms, connectPlatform, disconnectPlatform, studentProfile, setStudentProfile } = useAuth();
  const [handles, setHandles] = useState({});
  const [linkedinDraft, setLinkedinDraft] = useState(studentProfile.linkedinUrl || "");
  const [linkedinSaved, setLinkedinSaved] = useState(false);

  async function saveLinkedin(e) {
    e.preventDefault();
    const clean = linkedinDraft.trim();
    setStudentProfile((prev) => ({ ...prev, linkedinUrl: clean }));
    try {
      await studentService.updateProfile({
        external_links: { linkedin: clean },
      });
    } catch {
      // fallback to local state if unauthenticated
    }
    setLinkedinSaved(true);
    setTimeout(() => setLinkedinSaved(false), 2500);
  }

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <h1 className="text-xl font-semibold text-[#191919]">
          Connect Your Developer Profiles
        </h1>
        <p className="mt-1 text-xs text-[#666666]">
          Link public developer handles to showcase repositories, problem-solving consistency, and contest participation.
        </p>

        <div className="mt-4 flex items-start gap-2.5 rounded-md border border-[#D9DDE3] bg-[#E8F3FF] p-3 text-xs text-[#191919]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0A66C2]" />
          <div>
            <strong>Mock Integration Notice:</strong> External platform data shown below uses realistic mock datasets. Live connections will use authorised public APIs or OAuth — Credentia will never ask for your external account passwords.
          </div>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {platforms.map((plat) => {
          const Icon = PLATFORM_ICONS[plat.id] || Code2;
          const inputVal = handles[plat.id] ?? plat.username ?? "";

          return (
            <div key={plat.id} className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[#D9DDE3] bg-[#F8F9FA] text-[#0A66C2]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-[#191919]">{plat.name}</h2>
                    <p className="text-xs text-[#666666]">{plat.description}</p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded px-2.5 py-1 text-xs font-semibold ${
                    plat.connected
                      ? "bg-[#E6F4EA] text-[#188038]"
                      : "bg-[#F3F2EF] text-[#666666]"
                  }`}
                >
                  {plat.connected ? "Connected (Mock)" : "Not Connected"}
                </span>
              </div>

              {/* Handle + Connect / Disconnect */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setHandles((prev) => ({ ...prev, [plat.id]: e.target.value }))}
                  placeholder={`Public ${plat.name} username`}
                  aria-label={`${plat.name} username`}
                  className="flex-1 rounded border border-[#D9DDE3] px-3 py-1.5 text-xs text-[#191919]"
                />
                {plat.connected ? (
                  <>
                    <button
                      type="button"
                      onClick={() => connectPlatform(plat.id, inputVal)}
                      className="inline-flex items-center gap-1 rounded border border-[#0A66C2] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Sync
                    </button>
                    <button
                      type="button"
                      onClick={() => disconnectPlatform(plat.id)}
                      className="rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#666666] hover:bg-[#FCE8E6] hover:text-[#C5221F]"
                    >
                      Disconnect
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => connectPlatform(plat.id, inputVal || `${plat.id}_demo_user`)}
                    className="rounded bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
                  >
                    Connect
                  </button>
                )}
              </div>

              {plat.lastSynced && (
                <div className="text-[11px] text-[#666666]">
                  Last synchronisation: {plat.lastSynced}
                </div>
              )}

              {/* Platform-specific Mock Metrics when connected */}
              {plat.connected && plat.id === "github" && (
                <div className="space-y-3 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[#666666]">Public Repositories: </span>
                      <strong className="text-[#191919]">{plat.details.publicRepos}</strong>
                    </div>
                    <div>
                      <span className="text-[#666666]">Yearly Commits: </span>
                      <strong className="text-[#191919]">{plat.details.commitsLastYear}</strong>
                    </div>
                  </div>
                  <div className="text-[#666666]">
                    <strong className="text-[#191919]">Languages: </strong>
                    {plat.details.topLanguages.join(" · ")}
                  </div>
                  <div className="text-[#666666]">{plat.details.contributionSummary}</div>
                  <div className="space-y-1.5 pt-1">
                    {plat.details.repositories.map((repo) => (
                      <div key={repo.name} className="flex items-center justify-between rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5">
                        <div>
                          <span className="font-semibold text-[#191919]">{repo.name}</span>{" "}
                          <span className="text-[#666666]">({repo.language})</span>
                          <div className="text-[11px] text-[#666666]">{repo.description}</div>
                        </div>
                        <a href={repo.url} target="_blank" rel="noreferrer" className="text-[#0A66C2]">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {plat.connected && plat.id === "leetcode" && (
                <div className="space-y-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 text-xs">
                  <div>
                    <span className="text-[#666666]">Problems Solved: </span>
                    <strong className="text-[#191919]">{plat.details.totalSolved}</strong>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded bg-[#E6F4EA] px-2 py-0.5 font-medium text-[#188038]">
                      Easy: {plat.details.easy}
                    </span>
                    <span className="rounded bg-[#FEF7E0] px-2 py-0.5 font-medium text-[#B7791F]">
                      Medium: {plat.details.medium}
                    </span>
                    <span className="rounded bg-[#FCE8E6] px-2 py-0.5 font-medium text-[#C5221F]">
                      Hard: {plat.details.hard}
                    </span>
                  </div>
                  <div className="text-[#666666]">{plat.details.contestPerformance}</div>
                </div>
              )}

              {plat.connected && plat.id === "codechef" && (
                <div className="grid grid-cols-2 gap-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 text-xs">
                  <div>Rating: <strong>{plat.details.rating} ({plat.details.stars})</strong></div>
                  <div>Contests: <strong>{plat.details.contests}</strong></div>
                  <div>Problems Solved: <strong>{plat.details.problemsSolved}</strong></div>
                  <div>Username: <strong>@{plat.username}</strong></div>
                </div>
              )}

              {plat.connected && plat.id === "hackerrank" && (
                <div className="space-y-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 text-xs">
                  <div>Skills: <strong>{plat.details.skills.join(" · ")}</strong></div>
                  <div>
                    Badges: <strong>{plat.details.badges}</strong> · Challenges:{" "}
                    <strong>{plat.details.challengesSolved}</strong>
                  </div>
                  <div>Certifications: {plat.details.certifications.join(", ")}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* LinkedIn Profile Connection */}
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded border border-[#D9DDE3] bg-[#E8F3FF] text-[#0A66C2]">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#191919]">LinkedIn Profile Connection</h2>
              <p className="text-xs text-[#666666]">
                Add and display your public LinkedIn profile link on your Credentia profile.
              </p>
            </div>
          </div>

          {studentProfile.linkedinUrl && (
            <a
              href={studentProfile.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A66C2] hover:underline"
            >
              Open LinkedIn Profile <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        <form onSubmit={saveLinkedin} className="mt-4 flex flex-wrap gap-2">
          <input
            type="url"
            value={linkedinDraft}
            onChange={(e) => setLinkedinDraft(e.target.value)}
            placeholder="https://linkedin.com/in/your-handle"
            className="flex-1 rounded border border-[#D9DDE3] px-3 py-2 text-xs text-[#191919]"
          />
          <button
            type="submit"
            className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
          >
            Save LinkedIn Link
          </button>
        </form>
        {linkedinSaved && (
          <div className="mt-2 text-xs font-medium text-[#188038]">
            LinkedIn profile link updated on your student profile.
          </div>
        )}
      </section>
    </div>
  );
}
