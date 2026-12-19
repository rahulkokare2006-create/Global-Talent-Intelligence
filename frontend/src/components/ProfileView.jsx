import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Briefcase,
  CheckCircle2,
  Edit3,
  FolderGit2,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import RankBadge from "./RankBadge";
import SkillBadge from "./SkillBadge";

export default function ProfileView({ initialProfile, isProfessional = false }) {
  const { credentials } = useAuth();
  const [profile, setProfile] = useState(initialProfile);
  const [editing, setEditing] = useState(false);
  const [draftHeadline, setDraftHeadline] = useState(initialProfile.headline);
  const [draftLocation, setDraftLocation] = useState(initialProfile.location);
  const [draftAbout, setDraftAbout] = useState(initialProfile.about);

  const userCredentials = credentials.filter((c) =>
    profile.credentialIds?.includes(c.id)
  );

  function handleSaveProfile(e) {
    e.preventDefault();
    setProfile((prev) => ({
      ...prev,
      headline: draftHeadline,
      location: draftLocation,
      about: draftAbout,
    }));
    setEditing(false);
  }

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          {/* PROFILE HEADER */}
          <section className="overflow-hidden rounded-lg border border-[#D9DDE3] bg-white">
            <div className="h-24 bg-[#E8F3FF]" />
            <div className="px-6 pb-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div
                  className="-mt-12 flex h-24 w-24 items-center justify-center rounded-full border-4 border-white text-2xl font-bold text-white"
                  style={{ backgroundColor: profile.avatarColor }}
                >
                  {profile.initials}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded border border-[#D9DDE3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {editing ? "Cancel" : "Edit profile"}
                  </button>
                  <Link
                    to="/assessments"
                    className="rounded bg-[#0A66C2] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
                  >
                    Verify New Skill
                  </Link>
                </div>
              </div>

              <div className="mt-3">
                <h1 className="text-2xl font-bold text-[#191919]">{profile.name}</h1>
                {isProfessional && profile.designation && (
                  <p className="mt-0.5 text-sm font-medium text-[#0A66C2]">
                    {profile.designation} at {profile.company}
                  </p>
                )}
                <p className="mt-1 text-sm text-[#191919]">{profile.headline}</p>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#666666]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {profile.location}
                  </span>
                  <span>·</span>
                  <span>
                    Total achievement points:{" "}
                    <strong className="text-[#191919]">
                      {profile.achievementPoints.toLocaleString()}
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    Profile completion:{" "}
                    <strong className="text-[#191919]">{profile.profileCompletion}%</strong>
                  </span>
                </div>

                <div className="mt-3">
                  <RankBadge rank={profile.credentiaRank} tier={profile.rankTier} />
                </div>
              </div>

              {editing && (
                <form
                  onSubmit={handleSaveProfile}
                  className="mt-5 space-y-3 rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4"
                >
                  <div className="text-xs font-semibold text-[#191919]">
                    Update Profile Summary (Demo Local Edit)
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#666666]">Headline</label>
                    <input
                      type="text"
                      value={draftHeadline}
                      onChange={(e) => setDraftHeadline(e.target.value)}
                      className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-sm text-[#191919]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#666666]">Location</label>
                    <input
                      type="text"
                      value={draftLocation}
                      onChange={(e) => setDraftLocation(e.target.value)}
                      className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-sm text-[#191919]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#666666]">About</label>
                    <textarea
                      rows={3}
                      value={draftAbout}
                      onChange={(e) => setDraftAbout(e.target.value)}
                      className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-sm text-[#191919]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
                  >
                    Save Changes
                  </button>
                </form>
              )}
            </div>
          </section>

          {/* 1. ABOUT */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <h2 className="text-base font-semibold text-[#191919]">About</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#191919]">{profile.about}</p>
          </section>

          {/* 2. VERIFIED SKILLS */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#191919]">
                  Verified Skills & Evidence
                </h2>
                <p className="text-xs text-[#666666]">
                  Scale: 0 = No evidence · 1 = Beginner · 2 = Working · 3 = Strong · 4 = Advanced
                </p>
              </div>
              <Link
                to="/assessments"
                className="text-xs font-semibold text-[#0A66C2] hover:underline"
              >
                Take Skill Assessment →
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {profile.skills.map((skill) => (
                <SkillBadge key={skill.name} skill={skill} />
              ))}
            </div>
          </section>

          {/* 3. PROJECTS */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
              <FolderGit2 className="h-4 w-4 text-[#0A66C2]" />
              Projects
            </h2>
            <div className="mt-3 divide-y divide-[#F3F2EF]">
              {profile.projects.map((proj) => (
                <div key={proj.title} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#191919]">{proj.title}</h3>
                    <span className="text-xs text-[#666666]">{proj.period}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#191919]">{proj.summary}</p>
                  <p className="mt-1 text-xs font-medium text-[#188038]">
                    Measurable outcome: {proj.metrics}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 5 & 6. WORK EXPERIENCE & INTERNSHIPS */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
              <Briefcase className="h-4 w-4 text-[#0A66C2]" />
              {isProfessional ? "Career History" : "Internships & Work Experience"}
            </h2>
            <div className="mt-3 divide-y divide-[#F3F2EF]">
              {[...(profile.internships || []), ...(profile.experience || [])].map((exp) => (
                <div key={`${exp.role}-${exp.company}`} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#191919]">{exp.role}</h3>
                      <div className="text-xs text-[#666666]">
                        {exp.company}
                        {exp.location ? ` · ${exp.location}` : ""}
                      </div>
                    </div>
                    <span className="text-xs text-[#666666]">{exp.period}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-[#191919]">{exp.summary}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 4. EDUCATION */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
              <GraduationCap className="h-4 w-4 text-[#0A66C2]" />
              Education
            </h2>
            <div className="mt-3 space-y-3">
              {profile.education.map((edu) => (
                <div key={edu.institution}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#191919]">{edu.institution}</h3>
                    <span className="text-xs text-[#666666]">{edu.period}</span>
                  </div>
                  <div className="text-xs font-medium text-[#191919]">{edu.degree}</div>
                  <p className="mt-1 text-xs text-[#666666]">{edu.details}</p>
                </div>
              ))}
            </div>
          </section>

          {/* PROFESSIONAL ONLY: LEADERSHIP & MENTORING */}
          {isProfessional && (
            <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
                <Users className="h-4 w-4 text-[#0A66C2]" />
                Leadership & Mentoring
              </h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#666666]">
                    Leadership Experience
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#191919]">
                    {(profile.leadership || []).map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0A66C2]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#666666]">
                    Mentoring Impact
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#191919]">
                    {(profile.mentoring || []).map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#188038]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* 7 & 8. CERTIFICATES & ACHIEVEMENTS */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h2 className="text-base font-semibold text-[#191919]">Certificates</h2>
                <div className="mt-3 space-y-2.5">
                  {profile.certificates.map((cert) => (
                    <div
                      key={cert.title}
                      className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs"
                    >
                      <div className="font-semibold text-[#191919]">{cert.title}</div>
                      <div className="mt-0.5 text-[#666666]">
                        {cert.issuer} · {cert.date}
                      </div>
                      <div
                        className={`mt-1 font-medium ${
                          cert.verified ? "text-[#188038]" : "text-[#B7791F]"
                        }`}
                      >
                        {cert.verified ? "Verified Certificate" : "Unverified Certificate (0 rank points)"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
                  <Award className="h-4 w-4 text-[#0A66C2]" />
                  Achievements
                </h2>
                <ul className="mt-3 space-y-2 text-xs text-[#191919]">
                  {profile.achievements.map((ach) => (
                    <li
                      key={ach}
                      className="rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-2"
                    >
                      {ach}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 9. DIGITAL CREDENTIALS */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
                <ShieldCheck className="h-4 w-4 text-[#0A66C2]" />
                Digital Credentials
              </h2>
              <Link
                to="/credentials"
                className="text-xs font-semibold text-[#0A66C2] hover:underline"
              >
                Manage All →
              </Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {userCredentials.map((cred) => (
                <div
                  key={cred.id}
                  className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#191919]">{cred.skillName}</span>
                    <span className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]">
                      Level {cred.verifiedLevel}
                    </span>
                  </div>
                  <div className="mt-1 text-[#666666]">
                    ID: {cred.id} · Status: {cred.status}
                  </div>
                  <Link
                    to={`/credentials/verify/${cred.id}`}
                    className="mt-2 inline-block font-semibold text-[#0A66C2] hover:underline"
                  >
                    Verify Credential →
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* 10. PROFESSIONAL ACTIVITY */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <h2 className="text-base font-semibold text-[#191919]">Professional Activity</h2>
            <ul className="mt-3 space-y-2 text-xs text-[#666666]">
              {profile.activitySummary.map((item) => (
                <li key={item} className="border-l-2 border-[#0A66C2] pl-3 text-[#191919]">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* PROFILE RIGHT SIDEBAR */}
        <aside className="space-y-4">
          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 text-xs">
            <h3 className="text-sm font-semibold text-[#191919]">How Credentia Rank Works</h3>
            <p className="mt-1.5 leading-relaxed text-[#666666]">
              Ranking reflects verified skill assessments, projects, experience, internships, leadership, mentoring, and measurable achievements.
            </p>
            <div className="mt-3 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-[#666666]">
              <div className="font-semibold text-[#191919]">Excluded from Ranking:</div>
              <p className="mt-1">Likes, followers, ordinary posts, and unverified claims.</p>
            </div>
          </div>

          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 text-xs">
            <h3 className="text-sm font-semibold text-[#191919]">Quick Actions</h3>
            <div className="mt-3 space-y-2">
              <Link
                to="/roadmap"
                className="block rounded border border-[#D9DDE3] px-3 py-2 font-medium text-[#191919] hover:bg-[#F3F2EF]"
              >
                View Career Roadmap
              </Link>
              <Link
                to="/credentials"
                className="block rounded border border-[#D9DDE3] px-3 py-2 font-medium text-[#191919] hover:bg-[#F3F2EF]"
              >
                Digital Credentials Wallet
              </Link>
              <Link
                to="/jobs"
                className="block rounded border border-[#D9DDE3] px-3 py-2 font-medium text-[#191919] hover:bg-[#F3F2EF]"
              >
                Browse Matched Jobs
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
