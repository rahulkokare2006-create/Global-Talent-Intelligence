import { useState } from "react";
import { Award, BookOpen, ExternalLink, FileText, Info, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { fileService, studentService } from "../api/services";
import UploadComponent from "../components/UploadComponent";

function statusBadge(status) {
  if (status === "Verified") return "bg-[#E6F4EA] text-[#188038]";
  if (status === "Under Review") return "bg-[#E8F3FF] text-[#0A66C2]";
  if (status === "Needs More Evidence" || status === "Pending") return "bg-[#FEF7E0] text-[#B7791F]";
  return "bg-[#FCE8E6] text-[#C5221F]";
}

export default function CertificatesCoursesPage() {
  const { certificates, addCertificate, courses, addCourse } = useAuth();
  const [activeTab, setActiveTab] = useState("certificates");
  const [showForm, setShowForm] = useState(false);

  // Certificate form state
  const [certName, setCertName] = useState("");
  const [certIssuer, setCertIssuer] = useState("");
  const [certIssueDate, setCertIssueDate] = useState("");
  const [certExpiryDate, setCertExpiryDate] = useState("");
  const [certId, setCertId] = useState("");
  const [certUrl, setCertUrl] = useState("");
  const [certSkill, setCertSkill] = useState("Python & FastAPI");
  const [certFile, setCertFile] = useState(null);

  // Course form state
  const [courseName, setCourseName] = useState("");
  const [coursePlatform, setCoursePlatform] = useState("");
  const [courseSkills, setCourseSkills] = useState("");
  const [courseDate, setCourseDate] = useState("");
  const [courseUrl, setCourseUrl] = useState("");
  const [courseFile, setCourseFile] = useState(null);

  async function handleAddCertificate(e) {
    e.preventDefault();
    let uploadedFileId = null;
    if (certFile?.rawFile) {
      try {
        const up = await fileService.upload(certFile.rawFile, "certificate", false);
        uploadedFileId = up?.data?.file_id || null;
      } catch {
        // continue with metadata
      }
    }
    try {
      await studentService.createItem({
        item_type: "certificate",
        title: certName,
        issuer_or_org: certIssuer,
        category: "Certificates",
        skills: [certSkill],
        date_label: certIssueDate,
        credential_id: certId,
        external_url: certUrl,
        file_id: uploadedFileId,
      });
    } catch {
      // fallback to local context state
    }
    addCertificate({
      name: certName,
      issuer: certIssuer,
      issueDate: certIssueDate,
      expiryDate: certExpiryDate,
      certificateId: certId,
      url: certUrl,
      relatedSkill: certSkill,
      fileInfo: certFile,
      notes: "Uploaded by student — pending verification review.",
    });
    setCertName("");
    setCertIssuer("");
    setCertIssueDate("");
    setCertExpiryDate("");
    setCertId("");
    setCertUrl("");
    setCertFile(null);
    setShowForm(false);
  }

  async function handleAddCourse(e) {
    e.preventDefault();
    const skillList = courseSkills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    let uploadedFileId = null;
    if (courseFile?.rawFile) {
      try {
        const up = await fileService.upload(courseFile.rawFile, "certificate", false);
        uploadedFileId = up?.data?.file_id || null;
      } catch {
        // continue
      }
    }
    try {
      await studentService.createItem({
        item_type: "course",
        title: courseName,
        issuer_or_org: coursePlatform,
        category: "Courses",
        skills: skillList,
        date_label: courseDate,
        external_url: courseUrl,
        file_id: uploadedFileId,
      });
    } catch {
      // fallback
    }
    addCourse({
      name: courseName,
      platform: coursePlatform,
      skillsLearned: skillList,
      completionDate: courseDate,
      url: courseUrl,
      fileInfo: courseFile,
    });
    setCourseName("");
    setCoursePlatform("");
    setCourseSkills("");
    setCourseDate("");
    setCourseUrl("");
    setCourseFile(null);
    setShowForm(false);
  }

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div>
          <h1 className="text-xl font-semibold text-[#191919]">My Certificates & Courses</h1>
          <p className="mt-1 text-xs text-[#666666]">
            Upload PDF certificates or JPG/PNG proof and track verification status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
        >
          <Plus className="h-4 w-4" />
          {activeTab === "certificates" ? "Add Certificate" : "Add Course"}
        </button>
      </div>

      {/* Important Policy Notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-[#D9DDE3] bg-[#E8F3FF] p-3.5 text-xs text-[#191919]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0A66C2]" />
        <div>
          <strong>Verification Rule:</strong> Uploading a certificate or course completion does not automatically mark a skill as verified. Practical assessments or verified projects are required for Credentia Skill Verification.
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveTab("certificates");
            setShowForm(false);
          }}
          className={`inline-flex items-center gap-1.5 rounded border px-4 py-2 text-xs font-semibold ${
            activeTab === "certificates"
              ? "border-[#0A66C2] bg-[#0A66C2] text-white"
              : "border-[#D9DDE3] bg-white text-[#191919]"
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          Certificates ({certificates.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("courses");
            setShowForm(false);
          }}
          className={`inline-flex items-center gap-1.5 rounded border px-4 py-2 text-xs font-semibold ${
            activeTab === "courses"
              ? "border-[#0A66C2] bg-[#0A66C2] text-white"
              : "border-[#D9DDE3] bg-white text-[#191919]"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Courses ({courses.length})
        </button>
      </div>

      {/* Upload Form */}
      {showForm && activeTab === "certificates" && (
        <form
          onSubmit={handleAddCertificate}
          className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#191919]">Upload Certificate</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#191919]">Certificate Name</label>
              <input
                required
                value={certName}
                onChange={(e) => setCertName(e.target.value)}
                placeholder="e.g. PostgreSQL Administration"
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Issuing Organisation</label>
              <input
                required
                value={certIssuer}
                onChange={(e) => setCertIssuer(e.target.value)}
                placeholder="e.g. Linux Foundation"
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Issue Date</label>
              <input
                type="date"
                required
                value={certIssueDate}
                onChange={(e) => setCertIssueDate(e.target.value)}
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Expiry Date (optional)</label>
              <input
                type="date"
                value={certExpiryDate}
                onChange={(e) => setCertExpiryDate(e.target.value)}
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Certificate ID (if available)</label>
              <input
                value={certId}
                onChange={(e) => setCertId(e.target.value)}
                placeholder="e.g. LF-2026-991"
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Certificate URL</label>
              <input
                type="url"
                value={certUrl}
                onChange={(e) => setCertUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#191919]">Related Skill</label>
              <input
                value={certSkill}
                onChange={(e) => setCertSkill(e.target.value)}
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <UploadComponent
              label="Upload Certificate (PDF, JPG, PNG)"
              fileInfo={certFile}
              onFileSelect={setCertFile}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded border border-[#D9DDE3] px-4 py-2 text-xs font-semibold text-[#666666]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
            >
              Submit Certificate
            </button>
          </div>
        </form>
      )}

      {showForm && activeTab === "courses" && (
        <form
          onSubmit={handleAddCourse}
          className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#191919]">Add Completed Course</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#191919]">Course Name</label>
              <input
                required
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="e.g. Distributed Systems Engineering"
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Platform</label>
              <input
                required
                value={coursePlatform}
                onChange={(e) => setCoursePlatform(e.target.value)}
                placeholder="e.g. Coursera, NPTEL, edX"
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">
                Skills Learned (comma-separated)
              </label>
              <input
                required
                value={courseSkills}
                onChange={(e) => setCourseSkills(e.target.value)}
                placeholder="Python & FastAPI, Docker"
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Completion Date</label>
              <input
                type="date"
                required
                value={courseDate}
                onChange={(e) => setCourseDate(e.target.value)}
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#191919]">Course URL</label>
              <input
                type="url"
                value={courseUrl}
                onChange={(e) => setCourseUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <UploadComponent
              label="Certificate Upload (PDF, JPG, PNG)"
              fileInfo={courseFile}
              onFileSelect={setCourseFile}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded border border-[#D9DDE3] px-4 py-2 text-xs font-semibold text-[#666666]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
            >
              Save Course
            </button>
          </div>
        </form>
      )}

      {/* Cards Display */}
      {activeTab === "certificates" ? (
        <div className="grid gap-4 md:grid-cols-2">
          {certificates.map((cert) => (
            <div key={cert.id} className="rounded-lg border border-[#D9DDE3] bg-white p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#191919]">{cert.name}</h2>
                  <div className="mt-0.5 text-xs text-[#666666]">
                    {cert.issuer} · Issued {cert.issueDate}
                    {cert.expiryDate ? ` · Expires ${cert.expiryDate}` : ""}
                  </div>
                </div>
                <span className={`shrink-0 rounded px-2.5 py-1 text-xs font-semibold ${statusBadge(cert.status)}`}>
                  {cert.status}
                </span>
              </div>

              {cert.certificateId && (
                <div className="mt-2 text-xs text-[#666666]">
                  Certificate ID: <span className="font-mono text-[#191919]">{cert.certificateId}</span>
                </div>
              )}

              {cert.fileInfo && (
                <div className="mt-3 flex items-center gap-2.5 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5 text-xs">
                  {cert.fileInfo.isImage && cert.fileInfo.previewUrl ? (
                    <img
                      src={cert.fileInfo.previewUrl}
                      alt={cert.fileInfo.name}
                      className="h-10 w-10 rounded border border-[#D9DDE3] object-cover"
                    />
                  ) : (
                    <FileText className="h-5 w-5 text-[#0A66C2]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-[#191919]">{cert.fileInfo.name}</div>
                    <div className="text-[11px] text-[#666666]">File preview ({cert.fileInfo.sizeLabel})</div>
                  </div>
                </div>
              )}

              <p className="mt-3 text-xs text-[#666666]">{cert.notes}</p>

              {cert.url && (
                <a
                  href={cert.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0A66C2] hover:underline"
                >
                  Open Certificate Link
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((course) => (
            <div key={course.id} className="rounded-lg border border-[#D9DDE3] bg-white p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#191919]">{course.name}</h2>
                  <div className="mt-0.5 text-xs text-[#666666]">
                    {course.platform} · Completed {course.completionDate}
                  </div>
                </div>
                <span className={`shrink-0 rounded px-2.5 py-1 text-xs font-semibold ${statusBadge(course.status)}`}>
                  {course.status}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {course.skillsLearned.map((sk) => (
                  <span key={sk} className="rounded bg-[#E8F3FF] px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]">
                    {sk}
                  </span>
                ))}
              </div>

              {course.fileInfo && (
                <div className="mt-3 flex items-center gap-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] p-2.5 text-xs">
                  <FileText className="h-4 w-4 text-[#0A66C2]" />
                  <span className="truncate font-medium text-[#191919]">{course.fileInfo.name}</span>
                </div>
              )}

              {course.url && (
                <a
                  href={course.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0A66C2] hover:underline"
                >
                  Open Course URL
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
