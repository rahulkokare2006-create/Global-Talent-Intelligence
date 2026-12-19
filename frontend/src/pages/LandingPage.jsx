import { Link } from "react-router-dom";
import {
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div id="top" className="bg-[#F3F2EF]">
      {/* HERO SECTION */}
      <section className="border-b border-[#D9DDE3] bg-white">
        <div className="mx-auto grid max-w-[1128px] items-center gap-10 px-4 py-12 md:grid-cols-12 md:py-16">
          <div className="md:col-span-7">
            <span className="inline-block rounded bg-[#E8F3FF] px-2.5 py-1 text-xs font-semibold text-[#0A66C2]">
              Don&apos;t just claim your skills. Prove them.
            </span>
            <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-[#191919] sm:text-4xl">
              Your Skills Deserve More Than a Resume.
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-[#666666]">
              Demonstrate what you can do, build trusted credentials and get discovered through your actual abilities.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="rounded bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#004182]"
              >
                Create Free Account
              </Link>
              <a
                href="#how-it-works"
                className="rounded border border-[#D9DDE3] bg-white px-5 py-2.5 text-sm font-semibold text-[#191919] hover:bg-[#F3F2EF]"
              >
                Explore How It Works
              </a>
              <Link
                to="/login"
                className="px-2 py-2 text-sm font-medium text-[#0A66C2] hover:underline"
              >
                Sign in →
              </Link>
            </div>
          </div>

          <div className="md:col-span-5">
            <div className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-5">
              <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-3">
                <div>
                  <div className="text-xs font-medium text-[#666666]">
                    Evidence-Based Skill Record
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

              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between rounded border border-[#D9DDE3] bg-white px-3 py-2">
                  <span className="text-[#666666]">Practical Assessment</span>
                  <span className="font-medium text-[#191919]">Query Optimization · 89/100</span>
                </div>
                <div className="flex items-center justify-between rounded border border-[#D9DDE3] bg-white px-3 py-2">
                  <span className="text-[#666666]">Verified Project</span>
                  <span className="font-medium text-[#191919]">QueryTrace Analyzer</span>
                </div>
                <div className="flex items-center justify-between rounded border border-[#D9DDE3] bg-white px-3 py-2">
                  <span className="text-[#666666]">Digital Credential</span>
                  <span className="font-medium text-[#188038]">CRD-2026-8841 · Active</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. HOW CREDENTIA WORKS */}
      <section id="how-it-works" className="mx-auto max-w-[1128px] px-4 py-12">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-[#191919]">1. How Credentia Works</h2>
          <p className="mt-1 text-sm text-[#666666]">
            A practical path from submitting evidence and passing assessments to earning trusted credentials.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "1",
              title: "Submit Real Evidence",
              desc: "Upload projects, certificates, courses, internships, and connect developer profiles.",
              icon: FileCheck2,
            },
            {
              step: "2",
              title: "Verify Your Skills",
              desc: "Complete practical coding, debugging, adaptive, and explanation-based assessments.",
              icon: ClipboardCheck,
            },
            {
              step: "3",
              title: "Earn Digital Credentials",
              desc: "Receive Level 0–4 skill credentials backed by transparent evidence records.",
              icon: Award,
            },
            {
              step: "4",
              title: "Get Discovered Fairly",
              desc: "Connect with recruiters searching by verified abilities instead of resume buzzwords.",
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

      {/* 2, 3, 4, 5: CORE PLATFORM PILLARS */}
      <section className="mx-auto max-w-[1128px] px-4 pb-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              num: "2. Skill Verification",
              text: "Distinguish Credentia Verified Skills (Levels 1–4) from unverified claims. Uploading a certificate alone never auto-verifies a skill.",
            },
            {
              num: "3. Digital Credentials",
              text: "Track issuance, expiry, issuer trust, and revocation status in a structured credential wallet and verification portal.",
            },
            {
              num: "4. Professional Identity",
              text: "Build a complete profile combining projects, coding platforms, research, internships, and one-click ATS-friendly resumes.",
            },
            {
              num: "5. Talent Discovery",
              text: "Evidence-only leaderboards and blind recruitment tools ensure opportunities reflect ability rather than popularity or college labels.",
            },
          ].map((pillar) => (
            <div key={pillar.num} className="rounded-lg border border-[#D9DDE3] bg-white p-5">
              <h3 className="text-sm font-semibold text-[#0A66C2]">{pillar.num}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#666666]">{pillar.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6, 7, 8: FOR STUDENTS, PROFESSIONALS, COMPANIES */}
      <section className="mx-auto max-w-[1128px] px-4 pb-12">
        <div className="grid gap-5 md:grid-cols-3">
          <div id="for-students" className="rounded-lg border border-[#D9DDE3] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="h-5 w-5 text-[#0A66C2]" />
              <h3 className="text-base font-semibold text-[#191919]">6. For Students</h3>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-[#666666]">
              <li>• Prove your abilities with projects, coding profiles, and assessments.</li>
              <li>• Build a 13-section verified student profile and 1-click resume.</li>
              <li>• Follow personalized career roadmaps to close missing skill gaps.</li>
            </ul>
            <Link to="/dashboard" className="mt-5 inline-block text-xs font-semibold text-[#0A66C2] hover:underline">
              Explore Student Dashboard →
            </Link>
          </div>

          <div id="for-professionals" className="rounded-lg border border-[#D9DDE3] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-[#0A66C2]" />
              <h3 className="text-base font-semibold text-[#191919]">7. For Professionals</h3>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-[#666666]">
              <li>• Showcase career history, architecture projects, and mentoring impact.</li>
              <li>• Earn specialist Level 3–4 credentials backed by practical evaluations.</li>
              <li>• Connect with peers and senior engineering opportunities.</li>
            </ul>
            <Link to="/professional/dashboard" className="mt-5 inline-block text-xs font-semibold text-[#0A66C2] hover:underline">
              Explore Professional Dashboard →
            </Link>
          </div>

          <div id="for-companies" className="rounded-lg border border-[#D9DDE3] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <Building2 className="h-5 w-5 text-[#0A66C2]" />
              <h3 className="text-base font-semibold text-[#191919]">8. For Companies</h3>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-[#666666]">
              <li>• Search candidates by demonstrated skills and verified Level 0–4 mastery.</li>
              <li>• Inspect matching vs. missing skills and real project evidence.</li>
              <li>• Enable Blind Recruitment Mode to evaluate fairly before shortlisting.</li>
            </ul>
            <Link to="/company" className="mt-5 inline-block text-xs font-semibold text-[#0A66C2] hover:underline">
              Explore Company Dashboard →
            </Link>
          </div>
        </div>
      </section>

      {/* 9. WHY CREDENTIA */}
      <section id="why-credentia" className="border-t border-[#D9DDE3] bg-white py-12">
        <div className="mx-auto max-w-[1128px] px-4">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-semibold text-[#191919]">9. Why Credentia?</h2>
              <p className="mt-1 text-sm text-[#666666]">
                A trustworthy talent platform built on evidence, clarity, and fairness.
              </p>
            </div>
            <ShieldCheck className="h-6 w-6 text-[#0A66C2]" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Evidence over claims",
                text: "Likes, followers, and ordinary posts never increase your Credentia Rank.",
              },
              {
                title: "Fair & transparent",
                text: "Clear 0–4 skill levels explain exactly what was assessed and why.",
              },
              {
                title: "No false verification",
                text: "Self-reported claims and uploaded certificates stay clearly marked until verified.",
              },
              {
                title: "Built for daily use",
                text: "Calm, practical tools for students, professionals, and hiring teams.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-lg border border-[#D9DDE3] bg-[#F8F9FA] p-4">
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
