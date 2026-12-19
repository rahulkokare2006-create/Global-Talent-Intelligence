import { Link } from "react-router-dom";
import { Award, Briefcase, CheckCircle2, ShieldCheck, Users } from "lucide-react";
import { PROFESSIONAL_PROFILE } from "../data/users";
import { useAuth } from "../context/AuthContext";
import RankBadge from "../components/RankBadge";
import PostCard from "../components/PostCard";

export default function ProfessionalDashboardPage() {
  const { posts } = useAuth();
  const profile = PROFESSIONAL_PROFILE;

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-bold text-white"
              style={{ backgroundColor: profile.avatarColor }}
            >
              {profile.initials}
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[#191919]">
                {profile.name} — {profile.designation} at {profile.company}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-[#666666]">
                <RankBadge rank={profile.credentiaRank} tier={profile.rankTier} compact />
                <span>Achievement Points: <strong className="text-[#191919]">{profile.achievementPoints.toLocaleString()}</strong></span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to="/profile/professional" className="rounded border border-[#D9DDE3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]">
              View Professional Profile
            </Link>
            <Link to="/credentials" className="rounded border border-[#D9DDE3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]">
              Digital Credentials
            </Link>
            <Link to="/assessments" className="rounded bg-[#0A66C2] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]">
              Take Specialist Assessment
            </Link>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 text-xs space-y-3">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
              <ShieldCheck className="h-4 w-4 text-[#0A66C2]" />
              Verified Capabilities
            </h2>
            {profile.skills.map((sk) => (
              <div key={sk.name} className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[#191919]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#188038]" />
                  {sk.name}
                </span>
                <span className="font-semibold text-[#0A66C2]">Lvl {sk.verifiedLevel}</span>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 text-xs">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
              <Users className="h-4 w-4 text-[#0A66C2]" />
              Leadership & Mentoring
            </h2>
            <ul className="mt-2.5 space-y-2 text-[#666666]">
              {[...profile.leadership, ...profile.mentoring].slice(0, 3).map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 text-xs">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#191919]">
              <Briefcase className="h-4 w-4 text-[#0A66C2]" />
              Senior Opportunities
            </h2>
            <Link to="/jobs" className="mt-2 inline-block font-semibold text-[#0A66C2] hover:underline">
              Explore Senior Platform Roles →
            </Link>
          </div>
        </aside>

        <section className="space-y-3">
          <div className="flex items-center justify-between rounded-lg border border-[#D9DDE3] bg-white px-4 py-3 text-xs">
            <span className="font-semibold text-[#191919]">Professional Network Feed</span>
            <span className="inline-flex items-center gap-1 text-[#666666]">
              <Award className="h-3.5 w-3.5 text-[#0A66C2]" />
              Evidence-based ranking only
            </span>
          </div>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </section>
      </div>
    </div>
  );
}
