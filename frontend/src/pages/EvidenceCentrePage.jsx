import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, FileCheck2, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { DEFAULT_RANKING_USER_ID, rankingService } from "../api/services";
import Modal from "../components/Modal";

const EVIDENCE_CATEGORIES = [
  "All",
  "Certificates",
  "Courses",
  "Projects",
  "GitHub repositories",
  "Coding achievements",
  "Internships",
  "Awards",
  "Research",
  "Work experience",
];

const EVIDENCE_STATUSES = [
  "All",
  "Not Submitted",
  "Pending Review",
  "Under Assessment",
  "Verified",
  "Needs More Evidence",
  "Rejected",
];

function statusStyle(status) {
  if (status === "Verified") return "bg-[#E6F4EA] text-[#188038]";
  if (status === "Under Assessment") return "bg-[#E8F3FF] text-[#0A66C2]";
  if (status === "Pending Review" || status === "Needs More Evidence")
    return "bg-[#FEF7E0] text-[#B7791F]";
  if (status === "Rejected") return "bg-[#FCE8E6] text-[#C5221F]";
  return "bg-[#F3F2EF] text-[#666666]";
}

export default function EvidenceCentrePage() {
  const { evidenceItems } = useAuth();
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedItem, setSelectedItem] = useState(null);
  const [livePoints, setLivePoints] = useState(null);

  useEffect(() => {
    let active = true;
    rankingService
      .getUserPoints(DEFAULT_RANKING_USER_ID)
      .then((res) => {
        if (active) setLivePoints(res.data);
      })
      .catch(() => {
        if (active) setLivePoints(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = evidenceItems.filter((item) => {
    if (categoryFilter !== "All" && item.category !== categoryFilter) return false;
    if (statusFilter !== "All" && item.status !== statusFilter) return false;
    return true;
  });

  const totalPoints = evidenceItems
    .filter((i) => i.status === "Verified")
    .reduce((acc, item) => acc + item.pointsAwarded, 0);

  return (
    <div className="mx-auto max-w-[1128px] px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D9DDE3] bg-white p-5">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-[#191919]">
            <FileCheck2 className="h-5 w-5 text-[#0A66C2]" />
            My Evidence
          </h1>
          <p className="mt-1 text-xs text-[#666666]">
            Centralised ledger of all submitted skill evidence, verification states, and awarded points.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-1.5 text-xs">
            Verified Evidence Points:{" "}
            <strong className="text-[#0A66C2]">{totalPoints.toLocaleString()}</strong>
          </div>
          <Link
            to="/certificates"
            className="rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#191919] hover:bg-[#F3F2EF]"
          >
            + Certificate / Course
          </Link>
          <Link
            to="/projects"
            className="rounded bg-[#0A66C2] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004182]"
          >
            + Add Project
          </Link>
        </div>
      </div>

      {/* Live AI Engine Verification Summary (PRD P1-P8) */}
      {livePoints && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#BCE2C6] bg-[#E6F4EA] px-4 py-3 text-xs">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#188038]" />
            <div>
              <div className="font-semibold text-[#188038]">
                Live AI Engine Ledger Connected — {livePoints.alias} ({livePoints.rank_label})
              </div>
              <div className="text-[#2D4F36]">{livePoints.why}</div>
            </div>
          </div>
          <Link
            to="/leaderboard"
            className="rounded border border-[#188038] bg-white px-3 py-1.5 font-semibold text-[#188038] hover:bg-[#F8F9FA]"
          >
            Inspect Full Ledger →
          </Link>
        </div>
      )}

      {/* Filters */}
      <div className="grid gap-3 rounded-lg border border-[#D9DDE3] bg-white p-4 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-medium text-[#666666]">Filter by Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs text-[#191919]"
          >
            {EVIDENCE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#666666]">
            Filter by Verification Status
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="mt-1 w-full rounded border border-[#D9DDE3] bg-white px-3 py-2 text-xs text-[#191919]"
          >
            {EVIDENCE_STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Evidence Items List */}
      <div className="overflow-hidden rounded-lg border border-[#D9DDE3] bg-white">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#666666]">
            No evidence items match the selected filters.
          </div>
        ) : (
          <div className="divide-y divide-[#D9DDE3]">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-[#F8F9FA]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-[#191919]">{item.title}</h2>
                    <span className="rounded bg-[#F3F2EF] px-2 py-0.5 text-[11px] font-medium text-[#666666]">
                      {item.category}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#666666]">
                    <span>Related Skill: <strong className="text-[#191919]">{item.relatedSkill}</strong></span>
                    <span>· Submitted: {item.submissionDate}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`rounded px-2.5 py-1 text-xs font-semibold ${statusStyle(item.status)}`}>
                    {item.status}
                  </span>

                  <div className="w-20 text-right text-xs">
                    {item.status === "Verified" ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#188038]">
                        <Award className="h-3.5 w-3.5" />+{item.pointsAwarded} pts
                      </span>
                    ) : (
                      <span className="text-[#666666]">0 pts</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="rounded border border-[#D9DDE3] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#E8F3FF]"
                  >
                    View details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <Modal
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.title || "Evidence Details"}
      >
        {selectedItem && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded bg-[#F3F2EF] px-2.5 py-1 font-medium text-[#191919]">
                {selectedItem.category}
              </span>
              <span className={`rounded px-2.5 py-1 font-semibold ${statusStyle(selectedItem.status)}`}>
                {selectedItem.status}
              </span>
            </div>
            <div>
              <span className="text-[#666666]">Related Skill: </span>
              <strong className="text-[#191919]">{selectedItem.relatedSkill}</strong>
            </div>
            <div>
              <span className="text-[#666666]">Submission Date: </span>
              <strong className="text-[#191919]">{selectedItem.submissionDate}</strong>
            </div>
            <div className="rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-sm text-[#191919]">
              {selectedItem.details}
            </div>
            {selectedItem.status === "Needs More Evidence" && (
              <p className="text-[#B7791F]">
                Additional supporting documentation or a practical skill assessment is requested before verification points can be awarded.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
