import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  Edit3,
  FileText,
  FolderGit2,
  GraduationCap,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import RankBadge from "./RankBadge";
import SkillBadge from "./SkillBadge";

function CrudSectionHeader({ icon: Icon, title, onAdd }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
        {Icon && <Icon className="h-4 w-4 text-[#0A66C2]" />}
        {title}
      </h2>
      {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1 rounded border border-[#D9DDE3] bg-white px-2.5 py-1 text-xs font-medium text-[#0A66C2] hover:bg-[#E8F3FF]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      )}
    </div>
  );
}

export default function ProfileView({ initialProfile, isProfessional = false }) {
  const {
    studentProfile,
    setStudentProfile,
    credentials,
    certificates,
    courses,
    projects,
    platforms,
    studentAchievements,
    totalAccumulatedPoints,
    dynamicOverallRank,
  } = useAuth();

  const [localProf, setLocalProf] = useState(initialProfile);
  const profile = isProfessional ? localProf : studentProfile;
  const updateProfile = isProfessional ? setLocalProf : setStudentProfile;

  const displayPoints = isProfessional ? profile.achievementPoints : totalAccumulatedPoints;
  const displayRank = isProfessional ? profile.credentiaRank : dynamicOverallRank;
  const verifiedSkillsCount = profile.skills.filter((s) => s.verified).length;
  const verifiedAchievementsCount = isProfessional
    ? profile.achievements.length
    : studentAchievements.filter((a) => a.status === "Verified").length;

  const [editingHeader, setEditingHeader] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftHeadline, setDraftHeadline] = useState(profile.headline);
  const [draftLocation, setDraftLocation] = useState(profile.location);
  const [draftEmail, setDraftEmail] = useState(profile.email);
  const [draftAbout, setDraftAbout] = useState(profile.about);

  // Simple inline Add/Edit modal states for Education, Skills, Experience, Achievements, Research, Coding Profiles
  const [activeForm, setActiveForm] = useState(null); // { section, index?, values }

  const userCredentials = credentials.filter((c) => profile.credentialIds?.includes(c.id));

  function handleSaveHeader(e) {
    e.preventDefault();
    updateProfile((prev) => ({
      ...prev,
      name: draftName,
      headline: draftHeadline,
      location: draftLocation,
      email: draftEmail,
      about: draftAbout,
    }));
    setEditingHeader(false);
  }

  function openForm(section, index = null, values = {}) {
    setActiveForm({ section, index, values });
  }

  function saveItemForm(e) {
    e.preventDefault();
    const { section, index, values } = activeForm;

    updateProfile((prev) => {
      const list = [...(prev[section] || [])];
      if (index !== null && index >= 0) {
        list[index] = values;
      } else {
        list.push(values);
      }
      return { ...prev, [section]: list };
    });
    setActiveForm(null);
  }

  function deleteItem(section, index) {
    updateProfile((prev) => ({
      ...prev,
      [section]: (prev[section] || []).filter((_, i) => i !== index),
    }));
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
                    onClick={() => setEditingHeader((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded border border-[#D9DDE3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {editingHeader ? "Cancel" : "Edit profile"}
                  </button>
                  <Link
                    to="/resume-builder"
                    className="inline-flex items-center gap-1.5 rounded border border-[#0A66C2] bg-[#E8F3FF] px-3.5 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#D8EAFF]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Build My Resume
                  </Link>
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
                    Achievement points:{" "}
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
                  <RankBadge
                    rank={displayRank}
                    points={displayPoints}
                    tier={profile.rankTier}
                  />
                </div>

                {/* MANDATORY PROFILE STATISTICS BAR */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-3.5 sm:grid-cols-4">
                  <div>
                    <div className="text-[11px] font-medium uppercase text-[#666666]">
                      Total Points
                    </div>
                    <div className="text-lg font-bold text-[#0A66C2]">
                      {displayPoints.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium uppercase text-[#666666]">
                      Overall Rank
                    </div>
                    <div className="text-lg font-bold text-[#191919]">#{displayRank}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium uppercase text-[#666666]">
                      Verified Achievements
                    </div>
                    <div className="text-lg font-bold text-[#188038]">
                      {verifiedAchievementsCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium uppercase text-[#666666]">
                      Verified Skills
                    </div>
                    <div className="text-lg font-bold text-[#191919]">
                      {verifiedSkillsCount}
                    </div>
                  </div>
                </div>
              </div>

              {editingHeader && (
                <form
                  onSubmit={handleSaveHeader}
                  className="mt-5 space-y-3 rounded-md border border-[#D9DDE3] bg-[#F8F9FA] p-4"
                >
                  <div className="text-xs font-semibold text-[#191919]">
                    A. Personal Information & About
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#666666]">Full Name</label>
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#666666]">Email</label>
                      <input
                        type="email"
                        value={draftEmail}
                        onChange={(e) => setDraftEmail(e.target.value)}
                        className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#666666]">Headline</label>
                      <input
                        type="text"
                        value={draftHeadline}
                        onChange={(e) => setDraftHeadline(e.target.value)}
                        className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#666666]">Location</label>
                      <input
                        type="text"
                        value={draftLocation}
                        onChange={(e) => setDraftLocation(e.target.value)}
                        className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#666666]">About</label>
                    <textarea
                      rows={3}
                      value={draftAbout}
                      onChange={(e) => setDraftAbout(e.target.value)}
                      className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
                  >
                    Save Personal Info
                  </button>
                </form>
              )}
            </div>
          </section>

          {/* A. PERSONAL INFORMATION & ABOUT */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <CrudSectionHeader
              title="A. Personal Information & About"
              onAdd={() => setEditingHeader(true)}
            />
            <p className="mt-2 text-sm leading-relaxed text-[#191919]">{profile.about}</p>
            <div className="mt-3 grid gap-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs sm:grid-cols-3">
              <div><span className="text-[#666666]">Email:</span> <span className="font-medium">{profile.email}</span></div>
              <div><span className="text-[#666666]">Location:</span> <span className="font-medium">{profile.location}</span></div>
              <div><span className="text-[#666666]">Account Role:</span> <span className="font-medium">{profile.role}</span></div>
            </div>
          </section>

          {/* B. EDUCATION */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <CrudSectionHeader
              icon={GraduationCap}
              title="B. Education"
              onAdd={() =>
                openForm("education", null, { institution: "", degree: "", period: "", details: "" })
              }
            />
            <div className="mt-3 space-y-3">
              {profile.education.map((edu, idx) => (
                <div key={`${edu.institution}-${idx}`} className="flex items-start justify-between gap-3 border-b border-[#F3F2EF] pb-3 last:border-0 last:pb-0">
                  <div>
                    <h3 className="text-sm font-semibold text-[#191919]">{edu.institution}</h3>
                    <div className="text-xs font-medium text-[#191919]">{edu.degree} · {edu.period}</div>
                    <p className="mt-1 text-xs text-[#666666]">{edu.details}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openForm("education", idx, edu)}
                      className="rounded p-1 text-[#666666] hover:bg-[#F3F2EF] hover:text-[#191919]"
                      aria-label="Edit education"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteItem("education", idx)}
                      className="rounded p-1 text-[#666666] hover:bg-[#FCE8E6] hover:text-[#C5221F]"
                      aria-label="Delete education"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* C. SKILLS */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <CrudSectionHeader
              title="C. Skills (Verified vs. Claimed)"
              onAdd={() =>
                openForm("skills", null, {
                  name: "",
                  claimedLevel: 2,
                  verifiedLevel: 0,
                  verified: false,
                  status: "Unverified Claim",
                  evidence: "Self-reported only — pass assessment or submit project to verify.",
                })
              }
            />
            <p className="mt-0.5 text-xs text-[#666666]">
              Scale: 0 = No evidence · 1 = Beginner · 2 = Working · 3 = Strong · 4 = Advanced
            </p>
            <div className="mt-4 space-y-3">
              {profile.skills.map((skill, idx) => (
                <div key={`${skill.name}-${idx}`} className="relative">
                  <SkillBadge skill={skill} />
                  {!skill.verified && (
                    <button
                      type="button"
                      onClick={() => deleteItem("skills", idx)}
                      className="mt-1 text-[11px] text-[#666666] hover:text-[#C5221F] hover:underline"
                    >
                      Remove self-claimed skill
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* D. PROJECTS */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
                <FolderGit2 className="h-4 w-4 text-[#0A66C2]" />
                D. Projects
              </h2>
              <Link to="/projects" className="text-xs font-semibold text-[#0A66C2] hover:underline">
                Manage Projects (Add / Edit / Delete) →
              </Link>
            </div>
            <div className="mt-3 divide-y divide-[#F3F2EF]">
              {(isProfessional ? profile.projects : projects).map((proj) => (
                <div key={proj.id || proj.title} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#191919]">{proj.title}</h3>
                    <span className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]">
                      {proj.status || (proj.verified ? "Verified" : "Under Review")}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#191919]">{proj.description || proj.summary}</p>
                  {(proj.individualContribution || proj.metrics) && (
                    <p className="mt-1 text-xs text-[#188038]">
                      {proj.individualContribution || proj.metrics}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* E & F. COURSES & CERTIFICATES */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
                <BookOpen className="h-4 w-4 text-[#0A66C2]" />
                E & F. Courses and Certificates
              </h2>
              <Link to="/certificates" className="text-xs font-semibold text-[#0A66C2] hover:underline">
                Upload / Manage Certificates & Courses →
              </Link>
            </div>

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#666666]">
                  Courses ({courses.length})
                </h3>
                <div className="mt-2 space-y-2">
                  {courses.map((c) => (
                    <div key={c.id} className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs">
                      <div className="font-semibold text-[#191919]">{c.name}</div>
                      <div className="text-[#666666]">{c.platform} · {c.completionDate}</div>
                      <div className="mt-1 font-medium text-[#0A66C2]">Status: {c.status}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#666666]">
                  Certificates ({certificates.length})
                </h3>
                <div className="mt-2 space-y-2">
                  {certificates.map((cert) => (
                    <div key={cert.id} className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs">
                      <div className="font-semibold text-[#191919]">{cert.name}</div>
                      <div className="text-[#666666]">{cert.issuer} · {cert.issueDate}</div>
                      <div className={`mt-1 font-medium ${cert.status === "Verified" ? "text-[#188038]" : "text-[#B7791F]"}`}>
                        Status: {cert.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* G & H. INTERNSHIPS & WORK EXPERIENCE */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <CrudSectionHeader
              icon={Briefcase}
              title={isProfessional ? "G & H. Career History" : "G & H. Internships & Work Experience"}
              onAdd={() =>
                openForm("experience", null, { role: "", company: "", period: "", summary: "" })
              }
            />
            <div className="mt-3 divide-y divide-[#F3F2EF]">
              {(profile.internships || []).map((exp, idx) => (
                <div key={`int-${idx}`} className="flex items-start justify-between gap-3 py-3 first:pt-0">
                  <div>
                    <h3 className="text-sm font-semibold text-[#191919]">{exp.role} (Internship)</h3>
                    <div className="text-xs text-[#666666]">{exp.company} · {exp.period}</div>
                    <p className="mt-1 text-sm text-[#191919]">{exp.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteItem("internships", idx)}
                    className="rounded p-1 text-[#666666] hover:text-[#C5221F]"
                    aria-label="Delete internship"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {(profile.experience || []).map((exp, idx) => (
                <div key={`exp-${idx}`} className="flex items-start justify-between gap-3 py-3 last:pb-0">
                  <div>
                    <h3 className="text-sm font-semibold text-[#191919]">{exp.role}</h3>
                    <div className="text-xs text-[#666666]">{exp.company} · {exp.period}</div>
                    <p className="mt-1 text-sm text-[#191919]">{exp.summary}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openForm("experience", idx, exp)}
                      className="rounded p-1 text-[#666666] hover:text-[#191919]"
                      aria-label="Edit experience"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteItem("experience", idx)}
                      className="rounded p-1 text-[#666666] hover:text-[#C5221F]"
                      aria-label="Delete experience"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* I & J. ACHIEVEMENTS & RESEARCH */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-5">
            <div>
              <CrudSectionHeader
                icon={Award}
                title="I. Achievements"
                onAdd={() => openForm("achievements", null, "")}
              />
              <ul className="mt-3 space-y-2 text-xs">
                {profile.achievements.map((ach, idx) => (
                  <li key={`${ach}-${idx}`} className="flex items-center justify-between gap-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-2">
                    <span>{ach}</span>
                    <button
                      type="button"
                      onClick={() => deleteItem("achievements", idx)}
                      className="text-[#666666] hover:text-[#C5221F]"
                      aria-label="Delete achievement"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#F3F2EF] pt-4">
              <CrudSectionHeader
                title="J. Research and Publications"
                onAdd={() =>
                  openForm("research", null, { title: "", venue: "", date: "", summary: "" })
                }
              />
              <div className="mt-3 space-y-2.5 text-xs">
                {(profile.research || []).length === 0 ? (
                  <p className="text-[#666666]">No publications added yet.</p>
                ) : (
                  (profile.research || []).map((pub, idx) => (
                    <div key={`${pub.title}-${idx}`} className="flex items-start justify-between gap-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3">
                      <div>
                        <div className="font-semibold text-[#191919]">{pub.title}</div>
                        <div className="text-[#666666]">{pub.venue} · {pub.date}</div>
                        <p className="mt-1 text-[#191919]">{pub.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteItem("research", idx)}
                        className="text-[#666666] hover:text-[#C5221F]"
                        aria-label="Delete publication"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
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

          {/* K. CODING & EXTERNAL PROFILES */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
                <Code2 className="h-4 w-4 text-[#0A66C2]" />
                K. GitHub, CodeChef & LinkedIn Profiles
              </h2>
              <Link to="/platforms" className="text-xs font-semibold text-[#0A66C2] hover:underline">
                Manage Connections →
              </Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {platforms.map((plat) => (
                <div key={plat.id} className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#191919]">{plat.name}</span>
                    <span className={plat.connected ? "font-medium text-[#188038]" : "text-[#666666]"}>
                      {plat.connected ? `@${plat.username} (Mock Connected)` : "Not Connected"}
                    </span>
                  </div>
                </div>
              ))}
              {profile.linkedinUrl && (
                <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#191919]">LinkedIn</span>
                    <a
                      href={profile.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#0A66C2] hover:underline"
                    >
                      {profile.linkedinUrl}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* L. DIGITAL CREDENTIALS */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#191919]">
                <ShieldCheck className="h-4 w-4 text-[#0A66C2]" />
                L. Digital Credentials
              </h2>
              <Link to="/credentials" className="text-xs font-semibold text-[#0A66C2] hover:underline">
                Manage All →
              </Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {userCredentials.map((cred) => (
                <div key={cred.id} className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#191919]">{cred.skillName}</span>
                    <span className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]">
                      Level {cred.verifiedLevel}
                    </span>
                  </div>
                  <div className="mt-1 text-[#666666]">ID: {cred.id} · {cred.status}</div>
                  <Link to={`/credentials/verify/${cred.id}`} className="mt-2 inline-block font-semibold text-[#0A66C2] hover:underline">
                    Verify Credential →
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* M. PROFESSIONAL ACTIVITY */}
          <section className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <h2 className="text-base font-semibold text-[#191919]">M. Professional Activity</h2>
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
            <h3 className="text-sm font-semibold text-[#191919]">Profile Tools</h3>
            <div className="mt-3 space-y-2">
              <Link to="/resume-builder" className="block rounded bg-[#0A66C2] px-3 py-2 text-center font-semibold text-white hover:bg-[#004182]">
                Build My Resume (1-Click)
              </Link>
              <Link to="/evidence" className="block rounded border border-[#D9DDE3] px-3 py-2 font-medium text-[#191919] hover:bg-[#F3F2EF]">
                My Evidence Centre
              </Link>
              <Link to="/projects" className="block rounded border border-[#D9DDE3] px-3 py-2 font-medium text-[#191919] hover:bg-[#F3F2EF]">
                My Projects
              </Link>
              <Link to="/certificates" className="block rounded border border-[#D9DDE3] px-3 py-2 font-medium text-[#191919] hover:bg-[#F3F2EF]">
                My Certificates & Courses
              </Link>
              <Link to="/platforms" className="block rounded border border-[#D9DDE3] px-3 py-2 font-medium text-[#191919] hover:bg-[#F3F2EF]">
                Connect Developer Profiles
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-[#D9DDE3] bg-white p-4 text-xs">
            <h3 className="text-sm font-semibold text-[#191919]">How Credentia Rank Works</h3>
            <p className="mt-1.5 leading-relaxed text-[#666666]">
              Ranking reflects verified skill assessments, projects, experience, internships, leadership, mentoring, and measurable achievements — never likes or followers.
            </p>
          </div>
        </aside>
      </div>

      {/* INLINE ADD / EDIT SECTION FORM MODAL */}
      {activeForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={saveItemForm}
            className="w-full max-w-md rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3"
          >
            <h3 className="text-base font-semibold text-[#191919]">
              {activeForm.index !== null ? "Edit" : "Add"} {activeForm.section}
            </h3>

            {activeForm.section === "education" && (
              <>
                <input
                  required
                  placeholder="Institution"
                  value={activeForm.values.institution}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, institution: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Degree / Program"
                  value={activeForm.values.degree}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, degree: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <input
                  placeholder="Period (e.g. 2023 – 2027)"
                  value={activeForm.values.period}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, period: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  placeholder="Coursework or notes"
                  value={activeForm.values.details}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, details: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
              </>
            )}

            {activeForm.section === "skills" && (
              <>
                <input
                  required
                  placeholder="Skill name (e.g. Go, GraphQL)"
                  value={activeForm.values.name}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, name: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <label className="block text-xs text-[#666666]">
                  Claimed Level (1–4)
                  <select
                    value={activeForm.values.claimedLevel}
                    onChange={(e) =>
                      setActiveForm((f) => ({
                        ...f,
                        values: { ...f.values, claimedLevel: Number(e.target.value) },
                      }))
                    }
                    className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value={1}>1 - Beginner</option>
                    <option value={2}>2 - Working</option>
                    <option value={3}>3 - Strong</option>
                    <option value={4}>4 - Advanced</option>
                  </select>
                </label>
              </>
            )}

            {activeForm.section === "experience" && (
              <>
                <input
                  required
                  placeholder="Role title"
                  value={activeForm.values.role}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, role: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Company / Organization"
                  value={activeForm.values.company}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, company: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <input
                  placeholder="Period"
                  value={activeForm.values.period}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, period: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <textarea
                  rows={3}
                  placeholder="Key responsibilities and measurable impact"
                  value={activeForm.values.summary}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, summary: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
              </>
            )}

            {activeForm.section === "achievements" && (
              <input
                required
                placeholder="Achievement title and year"
                value={activeForm.values}
                onChange={(e) => setActiveForm((f) => ({ ...f, values: e.target.value }))}
                className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            )}

            {activeForm.section === "research" && (
              <>
                <input
                  required
                  placeholder="Paper or technical note title"
                  value={activeForm.values.title}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, title: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <input
                  placeholder="Venue / Journal / Bulletin"
                  value={activeForm.values.venue}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, venue: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <input
                  placeholder="Date (e.g. Oct 2026)"
                  value={activeForm.values.date}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, date: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  placeholder="Summary"
                  value={activeForm.values.summary}
                  onChange={(e) =>
                    setActiveForm((f) => ({ ...f, values: { ...f.values, summary: e.target.value } }))
                  }
                  className="w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
                />
              </>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveForm(null)}
                className="rounded border border-[#D9DDE3] px-3.5 py-1.5 text-xs font-semibold text-[#666666]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
