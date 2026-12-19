import { CheckCircle2 } from "lucide-react";

const ROLE_KEYWORDS = {
  "Python Developer": ["python", "fastapi", "sql", "querytrace", "backend"],
  "Frontend Developer": ["react", "typescript", "ui", "campuslab", "frontend"],
  "Backend Developer": ["python", "fastapi", "sql", "docker", "kafka", "backend"],
  "Data Analyst": ["sql", "python", "querytrace", "data"],
  "Software Engineer": ["python", "sql", "react", "docker", "querytrace", "campuslab"],
  "UI/UX Designer": ["react", "ui", "campuslab", "accessibility"],
};

function isRelevant(text, targetRole) {
  const keys = ROLE_KEYWORDS[targetRole] || [];
  const lower = String(text || "").toLowerCase();
  return keys.some((k) => lower.includes(k));
}

export default function ResumePreview({
  template,
  targetRole,
  resumeData,
  sections,
  githubHandle,
}) {
  const verifiedSkills = resumeData.skills.filter((s) => s.verified);
  const selfDeclaredSkills = resumeData.skills.filter((s) => !s.verified);

  // Prioritize role-relevant skills and projects first
  const sortedVerified = [...verifiedSkills].sort(
    (a, b) => Number(isRelevant(b.name, targetRole)) - Number(isRelevant(a.name, targetRole))
  );
  const sortedProjects = [...resumeData.projects].sort(
    (a, b) =>
      Number(isRelevant(`${b.title} ${b.description}`, targetRole)) -
      Number(isRelevant(`${a.title} ${a.description}`, targetRole))
  );

  const isATS = template === "Simple ATS-Friendly";
  const isFreshGrad = template === "Fresh Graduate";

  function renderSection(secId) {
    switch (secId) {
      case "about":
        return (
          <div key="about" className="mt-4">
            <h2 className={`text-xs font-bold uppercase tracking-wider ${isATS ? "text-[#191919]" : "text-[#0A66C2]"} border-b border-[#D9DDE3] pb-1`}>
              Professional Summary
            </h2>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#191919]">{resumeData.about}</p>
          </div>
        );

      case "skills":
        return (
          <div key="skills" className="mt-4">
            <h2 className={`text-xs font-bold uppercase tracking-wider ${isATS ? "text-[#191919]" : "text-[#0A66C2]"} border-b border-[#D9DDE3] pb-1`}>
              Skills & Verification
            </h2>
            <div className="mt-1.5 space-y-1.5 text-[11px]">
              <div>
                <span className="font-semibold text-[#188038]">Credentia Verified Skills: </span>
                <span className="text-[#191919]">
                  {sortedVerified.map((s) => `${s.name} (Level ${s.verifiedLevel}/4)`).join(" · ")}
                </span>
              </div>
              {selfDeclaredSkills.length > 0 && (
                <div>
                  <span className="font-semibold text-[#666666]">Self-Declared Skills (Unverified): </span>
                  <span className="text-[#666666]">
                    {selfDeclaredSkills.map((s) => s.name).join(" · ")}
                  </span>
                </div>
              )}
            </div>
          </div>
        );

      case "projects":
        return (
          <div key="projects" className="mt-4">
            <h2 className={`text-xs font-bold uppercase tracking-wider ${isATS ? "text-[#191919]" : "text-[#0A66C2]"} border-b border-[#D9DDE3] pb-1`}>
              Key Projects
            </h2>
            <div className="mt-1.5 space-y-2">
              {sortedProjects.map((proj) => (
                <div key={proj.id || proj.title} className="text-[11px]">
                  <div className="flex items-center justify-between font-semibold text-[#191919]">
                    <span>
                      {proj.title}
                      {isRelevant(`${proj.title} ${proj.description}`, targetRole) && !isATS && (
                        <span className="ml-1.5 rounded bg-[#E8F3FF] px-1.5 py-0.5 text-[9px] font-medium text-[#0A66C2]">
                          Role Match
                        </span>
                      )}
                    </span>
                    <span className="font-normal text-[#666666]">
                      {proj.startDate || proj.period}
                    </span>
                  </div>
                  <p className="text-[#191919]">{proj.description || proj.summary}</p>
                  {proj.individualContribution && (
                    <p className="text-[#666666]">Contribution: {proj.individualContribution}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        );

      case "experience":
        return (
          <div key="experience" className="mt-4">
            <h2 className={`text-xs font-bold uppercase tracking-wider ${isATS ? "text-[#191919]" : "text-[#0A66C2]"} border-b border-[#D9DDE3] pb-1`}>
              Internships & Experience
            </h2>
            <div className="mt-1.5 space-y-2 text-[11px]">
              {[...(resumeData.internships || []), ...(resumeData.experience || [])].map((exp, i) => (
                <div key={`${exp.role}-${i}`}>
                  <div className="flex justify-between font-semibold text-[#191919]">
                    <span>{exp.role} — {exp.company}</span>
                    <span className="font-normal text-[#666666]">{exp.period}</span>
                  </div>
                  <p className="text-[#191919]">{exp.summary}</p>
                </div>
              ))}
            </div>
          </div>
        );

      case "education":
        return (
          <div key="education" className="mt-4">
            <h2 className={`text-xs font-bold uppercase tracking-wider ${isATS ? "text-[#191919]" : "text-[#0A66C2]"} border-b border-[#D9DDE3] pb-1`}>
              Education
            </h2>
            <div className="mt-1.5 space-y-1.5 text-[11px]">
              {resumeData.education.map((edu, i) => (
                <div key={`${edu.institution}-${i}`}>
                  <div className="flex justify-between font-semibold text-[#191919]">
                    <span>{edu.institution}</span>
                    <span className="font-normal text-[#666666]">{edu.period}</span>
                  </div>
                  <div className="text-[#191919]">{edu.degree}</div>
                  {edu.details && <div className="text-[#666666]">{edu.details}</div>}
                </div>
              ))}
            </div>
          </div>
        );

      case "certificates":
        return (
          <div key="certificates" className="mt-4">
            <h2 className={`text-xs font-bold uppercase tracking-wider ${isATS ? "text-[#191919]" : "text-[#0A66C2]"} border-b border-[#D9DDE3] pb-1`}>
              Certificates
            </h2>
            <ul className="mt-1.5 space-y-1 text-[11px] text-[#191919]">
              {resumeData.certificates.map((cert) => (
                <li key={cert.id || cert.name}>
                  • <strong>{cert.name}</strong> — {cert.issuer} ({cert.issueDate}) [
                  {cert.status === "Verified" ? "Credentia Verified" : cert.status}]
                </li>
              ))}
            </ul>
          </div>
        );

      case "achievements":
        return (
          <div key="achievements" className="mt-4">
            <h2 className={`text-xs font-bold uppercase tracking-wider ${isATS ? "text-[#191919]" : "text-[#0A66C2]"} border-b border-[#D9DDE3] pb-1`}>
              Achievements
            </h2>
            <ul className="mt-1.5 space-y-1 text-[11px] text-[#191919]">
              {resumeData.achievements.map((ach, i) => (
                <li key={`${ach}-${i}`}>• {ach}</li>
              ))}
            </ul>
          </div>
        );

      default:
        return null;
    }
  }

  return (
    <div
      className="mx-auto w-full max-w-[794px] border border-[#D9DDE3] bg-white p-8 text-[#191919] print:border-0 print:p-0"
      style={{ minHeight: "1020px" }}
    >
      {/* Resume Header */}
      <div
        className={`border-b pb-3 ${
          isATS ? "border-[#191919]" : isFreshGrad ? "border-[#0A66C2] bg-[#F8F9FA] p-4 rounded" : "border-[#0A66C2]"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-[#191919]">{resumeData.name}</h1>
            <p className="text-xs font-medium text-[#0A66C2]">
              Target Role: {targetRole} · {resumeData.headline}
            </p>
          </div>
          {!isATS && resumeData.credentiaRank && (
            <div className="inline-flex items-center gap-1 rounded bg-[#E8F3FF] px-2 py-1 text-[10px] font-semibold text-[#0A66C2]">
              <CheckCircle2 className="h-3 w-3 text-[#188038]" />
              Credentia Rank #{resumeData.credentiaRank}
            </div>
          )}
        </div>

        <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] text-[#666666]">
          <span>{resumeData.location}</span>
          <span>· {resumeData.email}</span>
          {githubHandle && <span>· github.com/{githubHandle}</span>}
        </div>
      </div>

      {/* Ordered Enabled Sections */}
      {sections.filter((s) => s.enabled).map((s) => renderSection(s.id))}
    </div>
  );
}
