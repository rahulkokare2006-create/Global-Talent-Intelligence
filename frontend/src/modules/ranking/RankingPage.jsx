import { useState } from "react";
import { Link } from "react-router-dom";
import { Award, ShieldCheck } from "lucide-react";
import { LEADERBOARD_ENTRIES } from "../../data/leaderboard";

export default function RankingPage() {
  const [category, setCategory] = useState("Student");
  const [skillFilter, setSkillFilter] = useState("All");
  const [professionFilter, setProfessionFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");
  const [experienceFilter, setExperienceFilter] = useState("All");

  const categoryEntries = LEADERBOARD_ENTRIES.filter((e) => e.category === category);

  const uniqueSkills = [
    "All",
    ...Array.from(new Set(categoryEntries.flatMap((e) => e.verifiedSkills))),
  ];
  const uniqueProfessions = [
    "All",
    ...Array.from(new Set(categoryEntries.map((e) => e.profession))),
  ];
  const uniqueLocations = [
    "All",
    ...Array.from(new Set(categoryEntries.map((e) => e.location))),
  ];
  const uniqueExperience = [
    "All",
    ...Array.from(new Set(categoryEntries.map((e) => e.experienceLevel))),
  ];

  const filtered = categoryEntries.filter((entry) => {
    if (skillFilter !== "All" && !entry.verifiedSkills.includes(skillFilter)) return false;
    if (professionFilter !== "All" && entry.profession !== professionFilter) return false;
    if (locationFilter !== "All" && entry.location !== locationFilter) return false;
    if (experienceFilter !== "All" && entry.experienceLevel !== experienceFilter) return false;
    return true;
  });

  function handleCategorySwitch(nextCat) {
    setCategory(nextCat);
    setSkillFilter("All");
    setProfessionFilter("All");
    setLocationFilter("All");
    setExperienceFilter("All");
  }

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div>
          <h1 className="text-xl font-semibold text-[#191919]">Credentia Talent Leaderboard</h1>
          <p className="mt-1 text-xs text-[#666666]">
            Rankings are computed strictly from verified skill assessments, practical projects, experience, and measurable achievements — never likes or followers.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded bg-[#E8F3FF] px-3 py-1.5 text-xs font-medium text-[#0A66C2]">
          <ShieldCheck className="h-4 w-4" />
          Evidence-Only Ranking
        </div>
      </div>

      {/* Category Tabs */}
      <div className="mt-4 flex gap-2">
        {["Student", "Professional"].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleCategorySwitch(cat)}
            className={`rounded border px-4 py-2 text-xs font-semibold ${
              category === cat
                ? "border-[#0A66C2] bg-[#0A66C2] text-white"
                : "border-[#D9DDE3] bg-white text-[#191919] hover:bg-[#F3F2EF]"
            }`}
          >
            {cat} Leaderboard
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="mt-4 grid gap-3 rounded-lg border border-[#D9DDE3] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-[11px] font-medium text-[#666666]">Skill</label>
          <select
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs text-[#191919]"
          >
            {uniqueSkills.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#666666]">Profession</label>
          <select
            value={professionFilter}
            onChange={(e) => setProfessionFilter(e.target.value)}
            className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs text-[#191919]"
          >
            {uniqueProfessions.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#666666]">Location</label>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs text-[#191919]"
          >
            {uniqueLocations.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#666666]">Experience Level</label>
          <select
            value={experienceFilter}
            onChange={(e) => setExperienceFilter(e.target.value)}
            className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs text-[#191919]"
          >
            {uniqueExperience.map((ex) => (
              <option key={ex} value={ex}>{ex}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Leaderboard List */}
      <div className="mt-4 overflow-hidden rounded-lg border border-[#D9DDE3] bg-white">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#666666]">
            No verified profiles match the selected filters.
          </div>
        ) : (
          <div className="divide-y divide-[#D9DDE3]">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-[#F8F9FA]"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[#D9DDE3] bg-[#F3F2EF] text-sm font-bold text-[#191919]">
                    #{entry.rank}
                  </div>

                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                    style={{ backgroundColor: entry.avatarColor }}
                  >
                    {entry.initials}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-[#191919]">{entry.name}</h2>
                      <span className="text-xs text-[#666666]">· {entry.location}</span>
                    </div>
                    <p className="text-xs text-[#666666]">{entry.headline}</p>
                    <p className="mt-1 text-[11px] text-[#188038]">{entry.evidenceHighlight}</p>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {entry.verifiedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1 text-sm font-bold text-[#191919]">
                      <Award className="h-4 w-4 text-[#0A66C2]" />
                      {entry.achievementPoints.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-[#666666]">Achievement pts</div>
                  </div>

                  <Link
                    to={entry.profilePath}
                    className="rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
                  >
                    View Profile
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
