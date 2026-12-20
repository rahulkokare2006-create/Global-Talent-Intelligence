/* ==========================================================================
   Team Aura — Industry Dashboard Logic (static/industry/industry.js)
   Implements:
     - U3: Company profile edit
     - I1: Job creation (custom or kit role)
     - I2: Blind ranked candidates (proven levels × weight × confidence)
     - I3: Candidate detail (evidence, confidence, claimed-not-demonstrated)
     - I4: Send invites & track status
     - I5: Record decision + structured feedback reason code -> skill gaps
     - I6: Company feed post
     - R3: Referral endorsement shown beside evidence (0 scoring impact)
   Works offline via ../../data/seed_data.json + localStorage persistence.
   ========================================================================== */
(function () {
  "use strict";

  const STORAGE_KEY = "team_aura_industry_state_v1";
  const CONFIDENCE_WEIGHT = { good: 1.0, provisional: 0.6, low: 0.3 };

  // Minimal inline fallback in case the page is opened via file:// without HTTP
  const INLINE_FALLBACK = {
    companies: [
      {
        company_id: "cmp-meridian",
        name: "Meridian Cloud Systems",
        initials: "MC",
        category: "Cloud Infrastructure & Developer APIs",
        description:
          "We hire strictly on verified skills, executed-code evidence, and project understanding — never college name, marks, or resume style.",
        website: "https://meridiancloud.example.com",
        location: "Bengaluru & Pune, India",
      },
    ],
    kit_roles: [
      {
        kit_id: "kit-backend-py",
        title: "Junior Backend Engineer (Python & SQL)",
        description: "Build and maintain validated REST APIs and indexed SQL schemas.",
        required_skills: [
          { skill: "Python", min_level: 3, weight: 0.4 },
          { skill: "SQL", min_level: 3, weight: 0.35 },
          { skill: "REST APIs", min_level: 2, weight: 0.15 },
          { skill: "Testing", min_level: 2, weight: 0.1 },
        ],
      },
    ],
    jobs: [
      {
        job_id: "job-101",
        company_id: "cmp-meridian",
        title: "Junior Backend Engineer (Python & SQL)",
        description: "Core telemetry API role evaluated blindly on verified skills.",
        status: "open",
        created_at: "2026-12-18T09:00:00Z",
        required_skills: [
          { skill: "Python", min_level: 3, weight: 0.4 },
          { skill: "SQL", min_level: 3, weight: 0.35 },
          { skill: "REST APIs", min_level: 2, weight: 0.15 },
          { skill: "Testing", min_level: 2, weight: 0.1 },
        ],
      },
    ],
    feedback_reason_codes: [
      { code: "SQL_BELOW_LEVEL", label: "SQL below required level", skill_gap: "SQL" },
      { code: "PYTHON_BELOW_LEVEL", label: "Python below required level", skill_gap: "Python" },
      { code: "TESTING_GAP", label: "Automated testing gap", skill_gap: "Testing" },
      { code: "NEEDS_LIVE_CHECK", label: "Needs live verification", skill_gap: "Verification" },
      { code: "SELECTED", label: "Selected for role", skill_gap: null },
    ],
    candidates: [
      {
        user_id: "11111111-1111-4111-8111-111111111111",
        alias: "aura-dev-104",
        goal_role: "Backend Engineer",
        overall_confidence: "good",
        credential_jti: "cred-jti-104-v2",
        verified_skills: [
          { skill: "Python", level: 4, range: "3.6–4.0", confidence: "good", status: "Verified", why: "Passed 14/15 hidden sandbox tests." },
          { skill: "SQL", level: 3, range: "2.7–3.3", confidence: "good", status: "Verified", why: "Adaptive Rasch test + schema task." },
          { skill: "REST APIs", level: 3, range: "2.6–3.3", confidence: "good", status: "Verified", why: "Validated endpoint task." },
          { skill: "Testing", level: 2, range: "1.7–2.4", confidence: "provisional", status: "Provisional", why: "Awaiting reviewer check." },
        ],
        claimed_not_demonstrated: ["Kubernetes", "Apache Kafka"],
        evidence: [
          { type: "Practical skill", title: "Python 3-challenge sandbox", status: "Verified", confidence: "good", note: "Executed-code evidence unlocks Level 4." },
        ],
        integrity_notes: [],
      },
    ],
    referrals: [],
    invites: [],
    feedback: [],
    posts: [],
  };

  let state = null;
  let selectedJobId = null;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      el.hidden = true;
    }, 3200);
  }

  function statusBadgeClass(status) {
    const s = String(status || "").toLowerCase();
    if (s === "verified" || s === "accepted" || s === "selected") return "badge-verified";
    if (s === "provisional" || s === "pending") return "badge-provisional";
    if (s.includes("live")) return "badge-live";
    if (s === "invalid" || s === "declined" || s === "not_selected") return "badge-invalid";
    return "badge-primary";
  }

  function formatDate(iso) {
    if (!iso) return "Just now";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Ignore storage quota errors
    }
  }

  async function loadInitialState() {
    const badge = document.getElementById("data-source-badge");
    // 1. Check local persisted demo edits first
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        state = JSON.parse(saved);
        if (badge) badge.textContent = "Saved Cohort State";
        return;
      }
    } catch (_err) {
      // continue to seed fetch
    }

    // 2. Load canonical seed_data.json
    try {
      const res = await fetch("../../data/seed_data.json", { cache: "no-store" });
      if (!res.ok) throw new Error("Seed fetch failed");
      state = await res.json();
      if (badge) badge.textContent = "Cohort Seed Loaded";
    } catch (_err) {
      state = JSON.parse(JSON.stringify(INLINE_FALLBACK));
      if (badge) badge.textContent = "Offline Fallback Seed";
    }
    saveState();
  }

  // Exact PRD v2 Blind Matching Formula (NEVER reads private_profile / protected attrs)
  function scoreCandidateForJob(candidate, job) {
    const skillMap = {};
    (candidate.verified_skills || []).forEach(function (s) {
      skillMap[s.skill.toLowerCase()] = s;
    });

    const reqs = job.required_skills || [];
    let totalWeight = 0;
    let earnedScore = 0;
    const matched = [];
    const gaps = [];
    const breakdown = [];

    reqs.forEach(function (req) {
      const w = Number(req.weight) > 0 ? Number(req.weight) : 1 / Math.max(reqs.length, 1);
      totalWeight += w;
      const found = skillMap[req.skill.toLowerCase()];
      const provenLevel = found ? Number(found.level) : 0;
      const conf = found ? found.confidence || "low" : "low";
      const confMult = CONFIDENCE_WEIGHT[conf] ?? 0.3;

      // Ratio capped at 1.0 when meeting/exceeding min_level, then scaled by confidence
      const ratio = req.min_level > 0 ? Math.min(provenLevel / req.min_level, 1) : 1;
      const contribution = ratio * confMult * w;
      earnedScore += contribution;

      if (provenLevel >= req.min_level && conf !== "low") {
        matched.push(req.skill + " L" + provenLevel);
      } else {
        gaps.push(req.skill + " (L" + provenLevel + "/" + req.min_level + ")");
      }

      breakdown.push({
        skill: req.skill,
        required: req.min_level,
        proven: provenLevel,
        confidence: conf,
        conf_mult: confMult,
        weight: Math.round(w * 100),
        why: found ? found.why : "No verified evidence yet.",
      });
    });

    const pct = totalWeight > 0 ? Math.round((earnedScore / totalWeight) * 1000) / 10 : 0;
    const rawConfWeight = CONFIDENCE_WEIGHT[candidate.overall_confidence] ?? 0.3;
    return {
      match_pct: pct,
      matched: matched,
      gaps: gaps,
      breakdown: breakdown,
      conf_weight: rawConfWeight,
    };
  }

  function getActiveCompany() {
    return (state.companies && state.companies[0]) || INLINE_FALLBACK.companies[0];
  }

  function getActiveJob() {
    if (!state.jobs || state.jobs.length === 0) return null;
    return state.jobs.find(function (j) { return j.job_id === selectedJobId; }) || state.jobs[0];
  }

  function getJobTitle(jobId) {
    const j = (state.jobs || []).find(function (x) { return x.job_id === jobId; });
    return j ? j.title : jobId;
  }

  function renderHeader() {
    const company = getActiveCompany();
    document.getElementById("company-name").textContent = company.name;
    document.getElementById("company-initials").textContent =
      company.initials ||
      company.name
        .split(/\s+/)
        .map(function (w) { return w[0] || ""; })
        .join("")
        .slice(0, 2)
        .toUpperCase();
    document.getElementById("company-meta").textContent =
      [company.category, company.location].filter(Boolean).join(" · ");
    document.getElementById("company-desc").textContent = company.description || "";

    document.getElementById("kpi-jobs").textContent = String((state.jobs || []).length);
    document.getElementById("kpi-candidates").textContent = String((state.candidates || []).length);
    document.getElementById("kpi-invites").textContent = String((state.invites || []).length);
    document.getElementById("kpi-feedback").textContent = String((state.feedback || []).length);
  }

  function renderJobSelectors() {
    const rankSel = document.getElementById("rank-job-select");
    const jobs = state.jobs || [];
    if (!selectedJobId && jobs.length > 0) selectedJobId = jobs[0].job_id;
    rankSel.innerHTML = jobs
      .map(function (j) {
        const sel = j.job_id === selectedJobId ? " selected" : "";
        return '<option value="' + escapeHtml(j.job_id) + '"' + sel + ">" + escapeHtml(j.title) + "</option>";
      })
      .join("");

    const kitSel = document.getElementById("kit-role-select");
    kitSel.innerHTML =
      '<option value="">-- Custom role --</option>' +
      (state.kit_roles || [])
        .map(function (k) {
          return '<option value="' + escapeHtml(k.kit_id) + '">' + escapeHtml(k.title) + "</option>";
        })
        .join("");
  }

  function renderCandidates() {
    const job = getActiveJob();
    const listEl = document.getElementById("candidates-list");
    const reqSummary = document.getElementById("job-req-summary");
    if (!job) {
      reqSummary.textContent = "Create a job in the Jobs tab to rank candidates.";
      listEl.innerHTML = "";
      return;
    }

    reqSummary.innerHTML =
      '<strong>Required for ' +
      escapeHtml(job.title) +
      ':</strong> ' +
      (job.required_skills || [])
        .map(function (r) {
          return (
            '<span class="skill-tag" style="margin-left:0.35rem;">' +
            escapeHtml(r.skill) +
            ' <span class="skill-level">L' +
            escapeHtml(r.min_level) +
            "+</span></span>"
          );
        })
        .join("");

    const confFilter = document.getElementById("confidence-filter").value;
    const ranked = (state.candidates || [])
      .filter(function (c) {
        if (confFilter === "good") return c.overall_confidence === "good";
        if (confFilter === "provisional") {
          return c.overall_confidence === "good" || c.overall_confidence === "provisional";
        }
        return true;
      })
      .map(function (c) {
        return { candidate: c, score: scoreCandidateForJob(c, job) };
      })
      .sort(function (a, b) {
        if (b.score.match_pct !== a.score.match_pct) {
          return b.score.match_pct - a.score.match_pct;
        }
        // Tie break on confidence (PRD P7)
        return b.score.conf_weight - a.score.conf_weight;
      });

    if (ranked.length === 0) {
      listEl.innerHTML = '<div class="card-muted small muted text-center">No candidates match this confidence filter.</div>';
      return;
    }

    listEl.innerHTML = ranked
      .map(function (item, idx) {
        const c = item.candidate;
        const sc = item.score;
        const meterClass = sc.match_pct >= 80 ? "high" : sc.match_pct >= 50 ? "mid" : "low";
        const ref = (state.referrals || []).find(function (r) {
          return r.job_id === job.job_id && r.candidate_user_id === c.user_id;
        });
        const existingInv = (state.invites || []).find(function (i) {
          return i.job_id === job.job_id && i.candidate_user_id === c.user_id;
        });

        return (
          '<article class="card card-muted stack-sm">' +
            '<div class="row-between">' +
              '<div>' +
                '<div class="row">' +
                  '<span class="badge badge-primary">#' + (idx + 1) + ' within cohort</span>' +
                  '<h3 style="font-size:1.05rem;">' + escapeHtml(c.alias) + "</h3>" +
                  '<span class="badge ' + statusBadgeClass(c.overall_confidence === "good" ? "verified" : c.overall_confidence) + '">' +
                    'Confidence: ' + escapeHtml(c.overall_confidence) +
                  "</span>" +
                  (ref ? '<span class="badge badge-live">Referred (0 pts impact)</span>' : "") +
                "</div>" +
                '<p class="xs muted mt-1">Blind ID · Goal: ' + escapeHtml(c.goal_role) + ' · Credential: <span class="mono">' + escapeHtml(c.credential_jti) + "</span></p>" +
              "</div>" +
              '<div class="text-right" style="min-width: 130px;">' +
                '<div class="strong" style="font-size:1.25rem;">' + sc.match_pct.toFixed(1) + "%</div>" +
                '<div class="meter mt-1"><div class="meter-fill ' + meterClass + '" style="width:' + Math.min(sc.match_pct, 100) + '%;"></div></div>' +
                '<div class="xs muted mt-1">Proven match score</div>' +
              "</div>" +
            "</div>" +
            '<div class="row mt-1">' +
              (c.verified_skills || [])
                .map(function (sk) {
                  return (
                    '<span class="skill-tag">' +
                    escapeHtml(sk.skill) +
                    ' <span class="skill-level">L' + escapeHtml(sk.level) + "</span>" +
                    ' <span class="badge ' + statusBadgeClass(sk.status) + '" style="padding:0.05rem 0.4rem;font-size:0.68rem;">' + escapeHtml(sk.status) + "</span>" +
                    "</span>"
                  );
                })
                .join("") +
            "</div>" +
            '<div class="row small mt-1">' +
              '<span style="color:var(--verified);"><strong>Met:</strong> ' + escapeHtml(sc.matched.join(", ") || "None yet") + "</span>" +
              '<span style="color:var(--provisional);"><strong>Gaps:</strong> ' + escapeHtml(sc.gaps.join(", ") || "None") + "</span>" +
            "</div>" +
            (ref
              ? '<div class="notice mt-1"><span><strong>Signed Referral (' + escapeHtml(ref.mentor_alias) + '):</strong> "' + escapeHtml(ref.note) + '" <span class="xs muted">(' + escapeHtml(ref.scoring_impact) + ")</span></span></div>"
              : "") +
            '<div class="row mt-2" style="justify-content: flex-end;">' +
              '<button type="button" class="btn btn-sm" data-action="detail" data-user-id="' + escapeHtml(c.user_id) + '">View Evidence &amp; Why</button>' +
              '<button type="button" class="btn btn-sm" data-action="feedback" data-user-id="' + escapeHtml(c.user_id) + '">Record Feedback</button>' +
              '<button type="button" class="btn btn-primary btn-sm" data-action="invite" data-user-id="' + escapeHtml(c.user_id) + '">' +
                (existingInv ? "Invite Sent (" + escapeHtml(existingInv.status) + ")" : "Send Invite") +
              "</button>" +
            "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderJobs() {
    const el = document.getElementById("jobs-list");
    el.innerHTML = (state.jobs || [])
      .map(function (j) {
        return (
          '<article class="card-muted stack-sm">' +
            '<div class="row-between">' +
              "<h3>" + escapeHtml(j.title) + "</h3>" +
              '<span class="badge badge-verified">' + escapeHtml(j.status || "open") + "</span>" +
            "</div>" +
            '<p class="small muted">' + escapeHtml(j.description) + "</p>" +
            '<div class="row">' +
              (j.required_skills || [])
                .map(function (r) {
                  return '<span class="skill-tag">' + escapeHtml(r.skill) + ' <span class="skill-level">L' + escapeHtml(r.min_level) + "+</span></span>";
                })
                .join("") +
            "</div>" +
            '<div class="row-between mt-1">' +
              '<span class="xs subtle">Posted ' + formatDate(j.created_at) + "</span>" +
              '<button type="button" class="btn btn-sm" data-select-job="' + escapeHtml(j.job_id) + '">View Ranked Cohort →</button>' +
            "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderInvites() {
    const tbody = document.getElementById("invites-tbody");
    const rows = state.invites || [];
    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="muted text-center">No invites sent yet.</td></tr>';
      return;
    }
    tbody.innerHTML = rows
      .map(function (inv) {
        return (
          "<tr>" +
            '<td class="strong">' + escapeHtml(inv.candidate_alias) + "</td>" +
            "<td>" + escapeHtml(getJobTitle(inv.job_id)) + "</td>" +
            '<td class="small">' + escapeHtml(inv.message) + "</td>" +
            '<td><span class="badge ' + statusBadgeClass(inv.status) + '">' + escapeHtml(inv.status) + "</span></td>" +
            '<td class="xs muted">' + formatDate(inv.sent_at) + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function renderFeedback() {
    const el = document.getElementById("feedback-list");
    const list = state.feedback || [];
    if (list.length === 0) {
      el.innerHTML = '<div class="card-muted small muted text-center">No decisions recorded yet.</div>';
      return;
    }
    el.innerHTML = list
      .map(function (fb) {
        return (
          '<article class="card-muted stack-sm">' +
            '<div class="row-between">' +
              '<div class="row">' +
                "<strong>" + escapeHtml(fb.candidate_alias) + "</strong>" +
                '<span class="small muted">' + escapeHtml(getJobTitle(fb.job_id)) + "</span>" +
              "</div>" +
              '<span class="badge ' + statusBadgeClass(fb.decision) + '">' + escapeHtml(fb.decision.replace(/_/g, " ")) + "</span>" +
            "</div>" +
            '<div class="small"><strong>Reason code:</strong> <span class="mono">' + escapeHtml(fb.reason_code) + "</span> — " + escapeHtml(fb.reason_label) + "</div>" +
            '<p class="small muted">' + escapeHtml(fb.message) + "</p>" +
            ((fb.skill_gaps || []).length > 0
              ? '<div class="row xs"><strong>Mapped to student roadmap gaps:</strong> ' +
                fb.skill_gaps.map(function (g) { return '<span class="badge badge-provisional">' + escapeHtml(g) + "</span>"; }).join("") +
                "</div>"
              : "") +
          "</article>"
        );
      })
      .join("");
  }

  function renderProfileAndPosts() {
    const c = getActiveCompany();
    document.getElementById("pf-name").value = c.name || "";
    document.getElementById("pf-category").value = c.category || "";
    document.getElementById("pf-location").value = c.location || "";
    document.getElementById("pf-website").value = c.website || "";
    document.getElementById("pf-desc").value = c.description || "";

    const postsEl = document.getElementById("company-posts-list");
    const posts = state.posts || [];
    if (posts.length === 0) {
      postsEl.innerHTML = '<p class="small muted">No company posts published yet.</p>';
      return;
    }
    postsEl.innerHTML = posts
      .map(function (p) {
        return (
          '<article class="card-muted stack-sm">' +
            '<div class="row-between">' +
              "<strong>" + escapeHtml(p.title) + "</strong>" +
              '<span class="xs subtle">' + formatDate(p.created_at) + "</span>" +
            "</div>" +
            '<p class="small muted">' + escapeHtml(p.body) + "</p>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderReasonCodes() {
    const sel = document.getElementById("fb-reason-code");
    sel.innerHTML = (state.feedback_reason_codes || [])
      .map(function (r) {
        return '<option value="' + escapeHtml(r.code) + '">' + escapeHtml(r.label) + " (" + escapeHtml(r.code) + ")</option>";
      })
      .join("");
  }

  function addSkillRow(skill, minLevel, weight) {
    const container = document.getElementById("job-skills-rows");
    const row = document.createElement("div");
    row.className = "row skill-input-row";
    row.style.flexWrap = "nowrap";
    row.innerHTML =
      '<input type="text" class="sk-name" placeholder="Skill (e.g. Python)" value="' + escapeHtml(skill || "") + '" style="flex:2;" />' +
      '<select class="sk-level" style="flex:1;">' +
        [0, 1, 2, 3, 4]
          .map(function (lv) {
            return '<option value="' + lv + '"' + (Number(minLevel ?? 2) === lv ? " selected" : "") + ">L" + lv + "+</option>";
          })
          .join("") +
      "</select>" +
      '<input type="number" class="sk-weight" step="0.05" min="0.05" max="1" value="' + escapeHtml(weight ?? 0.25) + '" title="Weight" style="width:76px;" />' +
      '<button type="button" class="btn btn-sm btn-danger" aria-label="Remove skill">×</button>';
    row.querySelector("button").addEventListener("click", function () {
      row.remove();
    });
    container.appendChild(row);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = false;
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  function openCandidateDetail(userId) {
    const candidate = (state.candidates || []).find(function (c) { return c.user_id === userId; });
    const job = getActiveJob();
    if (!candidate || !job) return;
    const score = scoreCandidateForJob(candidate, job);

    document.getElementById("detail-title").textContent = candidate.alias + " — Evidence Detail";
    document.getElementById("detail-subtitle").textContent =
      "Blind evaluation for " + job.title + " · Match: " + score.match_pct.toFixed(1) + "% within the seeded cohort";

    const ref = (state.referrals || []).find(function (r) {
      return r.job_id === job.job_id && r.candidate_user_id === candidate.user_id;
    });

    document.getElementById("detail-body").innerHTML =
      '<div class="stack-sm">' +
        "<h3>Proven Skill Breakdown &amp; Why</h3>" +
        '<div class="table-wrap"><table><thead><tr><th>Skill</th><th>Proven</th><th>Req</th><th>Conf.</th><th>Reason</th></tr></thead><tbody>' +
        score.breakdown
          .map(function (b) {
            return (
              "<tr>" +
                '<td class="strong">' + escapeHtml(b.skill) + "</td>" +
                "<td>L" + escapeHtml(b.proven) + "</td>" +
                "<td>L" + escapeHtml(b.required) + "</td>" +
                '<td><span class="badge ' + statusBadgeClass(b.confidence === "good" ? "verified" : b.confidence) + '">' + escapeHtml(b.confidence) + "</span></td>" +
                '<td class="small muted">' + escapeHtml(b.why) + "</td>" +
              "</tr>"
            );
          })
          .join("") +
        "</tbody></table></div>" +
      "</div>" +
      '<div class="stack-sm">' +
        "<h3>Verification Evidence</h3>" +
        (candidate.evidence || [])
          .map(function (ev) {
            return (
              '<div class="card-muted stack-sm">' +
                '<div class="row-between">' +
                  '<strong class="small">' + escapeHtml(ev.type) + ": " + escapeHtml(ev.title) + "</strong>" +
                  '<span class="badge ' + statusBadgeClass(ev.status) + '">' + escapeHtml(ev.status) + "</span>" +
                "</div>" +
                '<p class="xs muted">' + escapeHtml(ev.note) + "</p>" +
              "</div>"
            );
          })
          .join("") +
      "</div>" +
      '<div class="card-muted stack-sm">' +
        "<h3>Claimed but not demonstrated</h3>" +
        '<p class="xs muted">Listed by the candidate without verified evidence yet (0 points, never scored):</p>' +
        '<div class="row">' +
          ((candidate.claimed_not_demonstrated || []).length > 0
            ? candidate.claimed_not_demonstrated.map(function (sk) { return '<span class="badge">' + escapeHtml(sk) + "</span>"; }).join("")
            : '<span class="small muted">None</span>') +
        "</div>" +
      "</div>" +
      ((candidate.integrity_notes || []).length > 0
        ? '<div class="notice notice-provisional"><span><strong>Integrity notes (non-accusatory):</strong> ' + escapeHtml(candidate.integrity_notes.join(" · ")) + "</span></div>"
        : "") +
      (ref
        ? '<div class="notice"><span><strong>Signed Referral (' + escapeHtml(ref.mentor_alias) + '):</strong> "' + escapeHtml(ref.note) + '" — Token: <span class="mono">' + escapeHtml(ref.endorsement_token) + "</span>. <em>" + escapeHtml(ref.scoring_impact) + "</em></span></div>"
        : "");

    openModal("detail-modal");
  }

  function switchTab(tabName) {
    document.querySelectorAll("[data-tab]").forEach(function (btn) {
      const active = btn.getAttribute("data-tab") === tabName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.querySelectorAll(".tab-panel").forEach(function (panel) {
      panel.hidden = panel.id !== "tab-" + tabName;
    });
  }

  function renderAll() {
    renderHeader();
    renderJobSelectors();
    renderCandidates();
    renderJobs();
    renderInvites();
    renderFeedback();
    renderProfileAndPosts();
    renderReasonCodes();
  }

  function bindEvents() {
    // Tabs
    document.querySelectorAll("[data-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-tab"));
      });
    });

    // Close modals
    document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        closeModal(btn.getAttribute("data-close-modal"));
      });
    });

    // Ranking selectors
    document.getElementById("rank-job-select").addEventListener("change", function (e) {
      selectedJobId = e.target.value;
      renderCandidates();
    });
    document.getElementById("confidence-filter").addEventListener("change", renderCandidates);

    // Candidate card actions (delegated)
    document.getElementById("candidates-list").addEventListener("click", function (e) {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const action = btn.getAttribute("data-action");
      const userId = btn.getAttribute("data-user-id");
      const candidate = (state.candidates || []).find(function (c) { return c.user_id === userId; });
      const job = getActiveJob();
      if (!candidate || !job) return;

      if (action === "detail") {
        openCandidateDetail(userId);
      } else if (action === "invite") {
        document.getElementById("inv-candidate-id").value = candidate.user_id;
        document.getElementById("inv-candidate-alias").value = candidate.alias;
        document.getElementById("inv-target-label").textContent = candidate.alias;
        document.getElementById("inv-job-label").textContent = job.title;
        document.getElementById("inv-message").value =
          "Your verified skill evidence matches our " + job.title + " role. Would you like to accept an interview invite?";
        openModal("invite-modal");
      } else if (action === "feedback") {
        document.getElementById("fb-candidate-id").value = candidate.user_id;
        document.getElementById("fb-candidate-alias").value = candidate.alias;
        document.getElementById("fb-target-label").textContent = candidate.alias;
        document.getElementById("fb-job-label").textContent = job.title;
        document.getElementById("fb-message").value = "";
        openModal("feedback-modal");
      }
    });

    // Jump from jobs list to ranked cohort
    document.getElementById("jobs-list").addEventListener("click", function (e) {
      const btn = e.target.closest("button[data-select-job]");
      if (!btn) return;
      selectedJobId = btn.getAttribute("data-select-job");
      renderJobSelectors();
      renderCandidates();
      switchTab("candidates");
    });

    // Kit role auto-fill
    document.getElementById("kit-role-select").addEventListener("change", function (e) {
      const kit = (state.kit_roles || []).find(function (k) { return k.kit_id === e.target.value; });
      if (!kit) return;
      document.getElementById("job-title").value = kit.title;
      document.getElementById("job-desc").value = kit.description;
      document.getElementById("job-skills-rows").innerHTML = "";
      kit.required_skills.forEach(function (r) {
        addSkillRow(r.skill, r.min_level, r.weight);
      });
    });

    document.getElementById("add-skill-row-btn").addEventListener("click", function () {
      addSkillRow("", 2, 0.25);
    });

    // Create Job submit (I1)
    document.getElementById("create-job-form").addEventListener("submit", function (e) {
      e.preventDefault();
      const title = document.getElementById("job-title").value.trim();
      const desc = document.getElementById("job-desc").value.trim();
      const msg = document.getElementById("job-form-msg");
      const reqs = Array.from(document.querySelectorAll("#job-skills-rows .skill-input-row"))
        .map(function (row) {
          return {
            skill: row.querySelector(".sk-name").value.trim(),
            min_level: Number(row.querySelector(".sk-level").value),
            weight: Number(row.querySelector(".sk-weight").value) || 0.25,
          };
        })
        .filter(function (r) { return r.skill.length > 0; });

      if (!title || !desc || reqs.length === 0) {
        msg.textContent = "Enter a title, description, and at least one required skill.";
        return;
      }

      const newJob = {
        job_id: "job-" + (100 + (state.jobs || []).length + 1),
        company_id: getActiveCompany().company_id,
        title: title,
        description: desc,
        status: "open",
        created_at: new Date().toISOString(),
        required_skills: reqs,
      };
      state.jobs = state.jobs || [];
      state.jobs.unshift(newJob);
      selectedJobId = newJob.job_id;
      saveState();
      renderAll();
      e.target.reset();
      document.getElementById("job-skills-rows").innerHTML = "";
      addSkillRow("Python", 3, 0.5);
      addSkillRow("SQL", 3, 0.5);
      msg.textContent = "Job published and cohort ranked!";
      showToast("Published job: " + newJob.title);
      switchTab("candidates");
    });

    // Send Invite submit (I4)
    document.getElementById("invite-form").addEventListener("submit", function (e) {
      e.preventDefault();
      const job = getActiveJob();
      if (!job) return;
      state.invites = state.invites || [];
      const alias = document.getElementById("inv-candidate-alias").value;
      state.invites.unshift({
        invite_id: "inv-" + Date.now(),
        job_id: job.job_id,
        candidate_user_id: document.getElementById("inv-candidate-id").value,
        candidate_alias: alias,
        message: document.getElementById("inv-message").value.trim(),
        status: "pending",
        sent_at: new Date().toISOString(),
      });
      saveState();
      closeModal("invite-modal");
      renderAll();
      showToast("Interview invite sent to " + alias);
    });

    // Record Feedback submit (I5, A3)
    document.getElementById("feedback-form").addEventListener("submit", function (e) {
      e.preventDefault();
      const job = getActiveJob();
      if (!job) return;
      const code = document.getElementById("fb-reason-code").value;
      const codeObj = (state.feedback_reason_codes || []).find(function (r) { return r.code === code; });
      const alias = document.getElementById("fb-candidate-alias").value;
      const gaps = codeObj && codeObj.skill_gap ? [codeObj.skill_gap] : [];

      state.feedback = state.feedback || [];
      state.feedback.unshift({
        feedback_id: "fb-" + Date.now(),
        job_id: job.job_id,
        candidate_user_id: document.getElementById("fb-candidate-id").value,
        candidate_alias: alias,
        decision: document.getElementById("fb-decision").value,
        reason_code: code,
        reason_label: codeObj ? codeObj.label : code,
        skill_gaps: gaps,
        message: document.getElementById("fb-message").value.trim(),
        created_at: new Date().toISOString(),
      });
      saveState();
      closeModal("feedback-modal");
      renderAll();
      showToast("Structured feedback recorded for " + alias);
      switchTab("feedback");
    });

    // Save Company Profile (U3)
    document.getElementById("company-profile-form").addEventListener("submit", function (e) {
      e.preventDefault();
      const c = getActiveCompany();
      c.name = document.getElementById("pf-name").value.trim() || c.name;
      c.category = document.getElementById("pf-category").value.trim();
      c.location = document.getElementById("pf-location").value.trim();
      c.website = document.getElementById("pf-website").value.trim();
      c.description = document.getElementById("pf-desc").value.trim();
      saveState();
      renderHeader();
      document.getElementById("profile-form-msg").textContent = "Company profile saved.";
      showToast("Company profile updated.");
    });

    // Company Post (I6)
    document.getElementById("company-post-form").addEventListener("submit", function (e) {
      e.preventDefault();
      const title = document.getElementById("post-title").value.trim();
      const body = document.getElementById("post-body").value.trim();
      if (!title || !body) return;
      state.posts = state.posts || [];
      state.posts.unshift({
        post_id: "post-" + Date.now(),
        author_company: getActiveCompany().name,
        author_role: "industry",
        title: title,
        body: body,
        created_at: new Date().toISOString(),
      });
      saveState();
      e.target.reset();
      renderProfileAndPosts();
      document.getElementById("post-form-msg").textContent = "Posted to feed.";
      showToast("Published company post.");
    });
  }

  // Boot
  (async function init() {
    await loadInitialState();
    addSkillRow("Python", 3, 0.5);
    addSkillRow("SQL", 3, 0.5);
    bindEvents();
    renderAll();
  })();
})();
