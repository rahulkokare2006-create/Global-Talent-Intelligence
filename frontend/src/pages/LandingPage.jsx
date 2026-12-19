import { Link } from "react-router-dom";
import {
  Award,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  ShieldCheck,
  Building2,
  UserCheck,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="bg-[#F3F2EF]">
      {/* HERO SECTION */}
      <section className="border-b border-[#D9DDE3] bg-white">
        <div className="mx-auto grid max-w-[1128px] items-center gap-10 px-4 py-12 md:grid-cols-12 md:py-16">
          <div className="md:col-span-7">
            <span className="inline-block rounded bg-[#E8F3FF] px-2.5 py-1 text-xs font-semibold text-[#0A66C2]">
              Global Talent Intelligence Platform
            </span>
            <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-[#191919] sm:text-4xl">
              Your Skills Deserve to Be Recognised.
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-[#666666]">
              Demonstrate your abilities, earn trusted credentials and connect with opportunities worldwide.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="rounded bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#004182]"
              >
                Get Started
              </Link>
              <Link
                to="/leaderboard"
                className="rounded border border-[#D9DDE3] bg-white px-5 py-2.5 text-sm font-semibold text-[#191919] hover:bg-[#F3F2EF]"
              >
                Explore Talent
              </Link>
              <Link
                to="/dashboard"
                className="px-2 py-2 text-sm font-medium text-[#0A66C2] hover:underline"
              >
                Open Student Demo →
              </Link>
            </div>
          </div>

          {/* Subtle, practical skill verification representation */}
          <div className="md:col-span-5">
            <div className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-5">
              <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-3">
                <div>
                  <div className="text-xs font-medium text-[#666666]">
                    Skill Verification Record
                  </div>
                  <div className="text-sm font-semibold text-[#191919]">
                    SQL & Relational Modeling
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded bg-[#E8F3FF] px-2.5 py-1 text-xs font-semibold text-[#0A66C2]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#188038]" />
                  Level 3 · Strong
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded border border-[#D9DDE3] bg-white px-3 py-2">
                  <span className="text-[#666666]">Assessment Evidence</span>
                  <span className="font-medium text-[#191919]">Query Lab · 89/100</span>
                </div>
                <div className="flex items-center justify-between rounded border border-[#D9DDE3] bg-white px-3 py-2">
                  <span className="text-[#666666]">Credential Status</span>
                  <span className="font-medium text-[#188038]">Active · CRD-2026-8841</span>
                </div>
                <div className="flex items-center justify-between rounded border border-[#D9DDE3] bg-white px-3 py-2">
                  <span className="text-[#666666]">Ranking Principle</span>
                  <span className="font-medium text-[#191919]">Evidence-based only</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. HOW CREDENTIA WORKS */}
      <section className="mx-auto max-w-[1128px] px-4 py-12">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-[#191919]">How Credentia Works</h2>
          <p className="mt-1 text-sm text-[#666666]">
            A straightforward four-step path from practical proof to verified career discovery.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "1",
              title: "Demonstrate your skills",
              desc: "Complete coding, debugging, adaptive, and explanation-based assessments.",
              icon: ClipboardCheck,
            },
            {
              step: "2",
              title: "Verify your achievements",
              desc: "Pair test outcomes with real projects, internships, and measurable work.",
              icon: FileCheck2,
            },
            {
              step: "3",
              title: "Earn digital credentials",
              desc: "Receive structured Level 0–4 credentials with transparent evidence records.",
              icon: Award,
            },
            {
              step: "4",
              title: "Get discovered by recruiters",
              desc: "Match with companies searching by verified skills rather than pedigree.",
              icon: Briefcase,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="rounded-lg border border-[#D9DDE3] bg-white p-5">
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded bg-[#E8F3FF] text-[#0A66C2]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold text-[#666666]">Step {item.step}</span>
                </div>
                <h3 className="mt-4 text-sm font-semibold text-[#191919]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#666666]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2, 3, 4: FOR STUDENTS, PROFESSIONALS, COMPANIES */}
      <section className="mx-auto max-w-[1128px] px-4 pb-12">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="h-5 w-5 text-[#0A66C2]" />
              <h3 className="text-base font-semibold text-[#191919]">For Students</h3>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-[#666666]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#188038]" />
                <span>Prove your abilities beyond marksheets and university names.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#188038]" />
                <span>Build your professional identity with verified projects.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#188038]" />
                <span>Discover internships and entry-level roles matched to your skills.</span>
              </li>
            </ul>
            <Link
              to="/dashboard"
              className="mt-5 inline-block text-xs font-semibold text-[#0A66C2] hover:underline"
            >
              View Student Dashboard →
            </Link>
          </div>

          <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-[#0A66C2]" />
              <h3 className="text-base font-semibold text-[#191919]">For Professionals</h3>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-[#666666]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#188038]" />
                <span>Showcase production experience, leadership, and mentoring impact.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#188038]" />
                <span>Build professional credibility backed by verified credentials.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#188038]" />
                <span>Connect with senior engineering teams and specialist opportunities.</span>
              </li>
            </ul>
            <Link
              to="/profile/professional"
              className="mt-5 inline-block text-xs font-semibold text-[#0A66C2] hover:underline"
            >
              View Professional Profile →
            </Link>
          </div>

          <div className="rounded-lg border border-[#D9DDE3] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <Building2 className="h-5 w-5 text-[#0A66C2]" />
              <h3 className="text-base font-semibold text-[#191919]">For Companies</h3>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-[#666666]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#188038]" />
                <span>Discover verified talent with transparent evidence and match scores.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#188038]" />
                <span>Search by demonstrated skills and verified Level 0–4 benchmarks.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#188038]" />
                <span>Evaluate fairly using Blind Recruitment Mode before shortlisting.</span>
              </li>
            </ul>
            <Link
              to="/company"
              className="mt-5 inline-block text-xs font-semibold text-[#0A66C2] hover:underline"
            >
              Open Company Dashboard →
            </Link>
          </div>
        </div>
      </section>

      {/* 5. WHY CREDENTIA */}
      <section className="border-t border-[#D9DDE3] bg-white py-12">
        <div className="mx-auto max-w-[1128px] px-4">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold text-[#191919]">Why Credentia?</h2>
              <p className="mt-1 text-sm text-[#666666]">
                Designed for trust, clarity, and merit-based career progression.
              </p>
            </div>
            <ShieldCheck className="h-6 w-6 text-[#0A66C2]" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Evidence-based skill assessment",
                text: "Every verified level links back to practical coding, debugging, and written reasoning evidence.",
              },
              {
                title: "Transparent skill levels",
                text: "Clear 0–4 scale (No evidence to Advanced) separates verified mastery from self-reported claims.",
              },
              {
                title: "Fair talent discovery",
                text: "Likes, followers, and college labels never inflate your Credentia Rank.",
              },
              {
                title: "Verifiable credentials",
                text: "Track issuance, expiry, issuer trust, and revocation status in one organized ledger.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-4"
              >
                <h3 className="text-sm font-semibold text-[#191919]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#666666]">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
