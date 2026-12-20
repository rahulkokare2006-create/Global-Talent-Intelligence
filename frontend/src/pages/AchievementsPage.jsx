import { useState } from "react";
import { Award, CheckCircle2, Clock, FileText, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import UploadComponent from "../components/UploadComponent";

const ACHIEVEMENT_CATEGORIES = [
  "Hackathons",
  "Competitions",
  "Technical achievements",
  "Academic achievements",
  "Internships",
  "Awards",
  "Other accomplishments",
];

export default function AchievementsPage() {
  const { studentAchievements, addAchievement } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(ACHIEVEMENT_CATEGORIES[0]);
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [fileInfo, setFileInfo] = useState(null);

  function handleSubmit(e) {
    e.preventDefault();
    addAchievement({
      title,
      category,
      date,
      description,
      fileInfo,
    });
    setTitle("");
    setDate("");
    setDescription("");
    setFileInfo(null);
    setShowForm(false);
  }

  const visible =
    categoryFilter === "All"
      ? studentAchievements
      : studentAchievements.filter((a) => a.category === categoryFilter);

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-[#191919]">
            <Award className="h-5 w-5 text-[#0A66C2]" />
            My Achievements
          </h1>
          <p className="mt-1 text-xs text-[#666666]">
            Submit hackathons, competitions, internships, awards, and technical accomplishments with supporting proof.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
        >
          <Plus className="h-4 w-4" />
          Add Achievement
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#191919]">Submit New Achievement</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#191919]">Achievement Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Winner — Regional Cloud Systems Hackathon"
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#191919]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs"
              >
                {ACHIEVEMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#191919]">Achievement Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
              />
            </div>
            <UploadComponent
              label="Supporting Document (PDF, JPG, PNG)"
              fileInfo={fileInfo}
              onFileSelect={setFileInfo}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#191919]">Description</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you built or achieved and measurable outcomes..."
              className="mt-1 w-full rounded border border-[#D9DDE3] px-3 py-2 text-xs"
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
              Submit for Verification
            </button>
          </div>
        </form>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {["All", ...ACHIEVEMENT_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded border px-3 py-1 text-xs font-medium ${
              categoryFilter === cat
                ? "border-[#0A66C2] bg-[#E8F3FF] text-[#0A66C2]"
                : "border-[#D9DDE3] bg-white text-[#666666] hover:text-[#191919]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Achievements List */}
      <div className="space-y-3">
        {visible.map((ach) => (
          <div key={ach.id} className="rounded-lg border border-[#D9DDE3] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-[#191919]">{ach.title}</h2>
                  <span className="rounded bg-[#F3F2EF] px-2 py-0.5 text-[11px] font-medium text-[#666666]">
                    {ach.category}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-[#666666]">Date: {ach.date}</div>
              </div>

              <div className="flex items-center gap-2">
                {ach.status === "Verified" ? (
                  <>
                    <span className="inline-flex items-center gap-1 rounded bg-[#E6F4EA] px-2.5 py-1 text-xs font-semibold text-[#188038]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified
                    </span>
                    <span className="rounded bg-[#E8F3FF] px-2.5 py-1 text-xs font-bold text-[#0A66C2]">
                      +{ach.pointsAwarded} pts
                    </span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded bg-[#FEF7E0] px-2.5 py-1 text-xs font-semibold text-[#B7791F]">
                    <Clock className="h-3.5 w-3.5" />
                    {ach.status} (0 pts until verified)
                  </span>
                )}
              </div>
            </div>

            <p className="mt-2.5 text-sm text-[#191919]">{ach.description}</p>

            {ach.fileInfo && (
              <div className="mt-3 inline-flex items-center gap-2 rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-1.5 text-xs">
                <FileText className="h-3.5 w-3.5 text-[#0A66C2]" />
                <span>{ach.fileInfo.name}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
