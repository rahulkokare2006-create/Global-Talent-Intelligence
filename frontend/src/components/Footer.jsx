import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="mt-12 border-t border-[#D9DDE3] bg-white">
      <div className="mx-auto max-w-[1128px] px-4 py-8">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded bg-[#0A66C2] text-sm font-bold text-white">
                C
              </div>
              <span className="text-base font-bold tracking-tight text-[#191919]">
                Credentia
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#666666]">
              Global Talent Intelligence Platform built around verified skills, transparent evidence, and fair opportunity discovery.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#191919]">
              Platform
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#666666]">
              <li><Link to="/dashboard" className="hover:text-[#0A66C2] hover:underline">Home Feed</Link></li>
              <li><Link to="/assessments" className="hover:text-[#0A66C2] hover:underline">Skill Assessments</Link></li>
              <li><Link to="/credentials" className="hover:text-[#0A66C2] hover:underline">Digital Credentials</Link></li>
              <li><Link to="/leaderboard" className="hover:text-[#0A66C2] hover:underline">Talent Leaderboard</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#191919]">
              Careers & Hiring
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#666666]">
              <li><Link to="/jobs" className="hover:text-[#0A66C2] hover:underline">Browse Jobs</Link></li>
              <li><Link to="/roadmap" className="hover:text-[#0A66C2] hover:underline">Career Roadmap</Link></li>
              <li><Link to="/network" className="hover:text-[#0A66C2] hover:underline">My Network</Link></li>
              <li><Link to="/company" className="hover:text-[#0A66C2] hover:underline">Company Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#191919]">
              Contact & Integrity
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#666666]">
              <li>support@credentia.platform</li>
              <li>verification@credentia.platform</li>
              <li>Pune & Bengaluru, India</li>
              <li className="pt-1 text-[11px] text-[#666666]">
                Rankings reflect verified evidence only, never popularity.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[#D9DDE3] pt-4 text-xs text-[#666666]">
          <span>© 2026 Credentia. Global Talent Intelligence Platform.</span>
          <span>Demo mode with mock data · FastAPI integration ready</span>
        </div>
      </div>
    </footer>
  );
}
