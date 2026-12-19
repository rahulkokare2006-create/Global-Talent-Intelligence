import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="mt-12 border-t border-[#D9DDE3] bg-white print:hidden">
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
              Don&apos;t just claim your skills. Prove them. Evidence-based Global Talent Intelligence Platform.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#191919]">
              Verification & Tools
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#666666]">
              <li><Link to="/evidence" className="hover:text-[#0A66C2] hover:underline">My Evidence Centre</Link></li>
              <li><Link to="/assessments" className="hover:text-[#0A66C2] hover:underline">Skill Assessments</Link></li>
              <li><Link to="/credentials" className="hover:text-[#0A66C2] hover:underline">Digital Credentials</Link></li>
              <li><Link to="/resume-builder" className="hover:text-[#0A66C2] hover:underline">Build My Resume</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#191919]">
              Opportunities & Network
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#666666]">
              <li><Link to="/jobs" className="hover:text-[#0A66C2] hover:underline">Browse Jobs</Link></li>
              <li><Link to="/leaderboard" className="hover:text-[#0A66C2] hover:underline">Talent Leaderboard</Link></li>
              <li><Link to="/roadmap" className="hover:text-[#0A66C2] hover:underline">Career Roadmap</Link></li>
              <li><Link to="/company" className="hover:text-[#0A66C2] hover:underline">Company Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#191919]">
              Company & Legal
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#666666]">
              <li><Link to="/#why-credentia" className="hover:text-[#0A66C2] hover:underline">About</Link></li>
              <li><a href="mailto:support@credentia.platform" className="hover:text-[#0A66C2] hover:underline">Contact</a></li>
              <li><Link to="/credentials/verify" className="hover:text-[#0A66C2] hover:underline">Privacy</Link></li>
              <li><Link to="/credentials/verify" className="hover:text-[#0A66C2] hover:underline">Terms</Link></li>
              <li><Link to="/#how-it-works" className="hover:text-[#0A66C2] hover:underline">Help</Link></li>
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
