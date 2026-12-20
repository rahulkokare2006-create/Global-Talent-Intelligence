import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { COMPANY_USER, PROFESSIONAL_PROFILE, STUDENT_PROFILE } from "../data/users";
import { INITIAL_POSTS } from "../data/posts";
import { INITIAL_CREDENTIALS } from "../data/credentials";
import { JOBS_LIST } from "../data/jobs";
import {
  INITIAL_CERTIFICATES,
  INITIAL_COURSES,
  INITIAL_DEVELOPER_PLATFORMS,
  INITIAL_EVIDENCE_ITEMS,
  INITIAL_PROJECTS,
} from "../data/evidence";
import { INITIAL_ACHIEVEMENTS, SCORING_RULES } from "../data/scoring";
import { rankingApi } from "../api/services";

const AuthContext = createContext(null);

const ROLE_PROFILES = {
  Student: STUDENT_PROFILE,
  Professional: PROFESSIONAL_PROFILE,
  Company: COMPANY_USER,
  Recruiter: COMPANY_USER,
};

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(STUDENT_PROFILE);

  const [studentProfile, setStudentProfile] = useState({
    ...STUDENT_PROFILE,
    linkedinUrl: "https://linkedin.com/in/aarav-kulkarni-demo",
    research: [
      {
        id: "res-1",
        title: "Practical Benchmarking of SQLite WAL Mode for Low-Concurrency Web Services",
        venue: "Department Technical Bulletin",
        date: "Jul 2026",
        summary: "Measured write-lock contention across 10k concurrent read/write requests.",
      },
    ],
    codingProfiles: [
      { id: "cp-1", platform: "GitHub", handle: "aarav-kulkarni-dev", url: "https://github.com/aarav-demo" },
      { id: "cp-2", platform: "CodeChef", handle: "aarav_cp", url: "https://codechef.com" },
    ],
  });

  // Live Python ranking engine state (single source of truth)
  const [backendPointsDetail, setBackendPointsDetail] = useState(null);
  const [backendRankingLoading, setBackendRankingLoading] = useState(true);
  const [backendRankingError, setBackendRankingError] = useState(null);

  const [posts, setPosts] = useState(INITIAL_POSTS);
  const [credentials, setCredentials] = useState(INITIAL_CREDENTIALS);
  const [certificates, setCertificates] = useState(INITIAL_CERTIFICATES);
  const [courses, setCourses] = useState(INITIAL_COURSES);
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [platforms, setPlatforms] = useState(INITIAL_DEVELOPER_PLATFORMS);
  const [evidenceItems, setEvidenceItems] = useState(INITIAL_EVIDENCE_ITEMS);
  const [studentAchievements, setStudentAchievements] = useState(INITIAL_ACHIEVEMENTS);
  const [scoringRules, setScoringRules] = useState(SCORING_RULES);

  const [recruiterJobs, setRecruiterJobs] = useState(JOBS_LIST);
  const [savedJobIds, setSavedJobIds] = useState(["job-101"]);
  const [appliedJobIds, setAppliedJobIds] = useState([]);
  const [connectedIds, setConnectedIds] = useState(["net-1"]);
  const [followingIds, setFollowingIds] = useState(["net-2"]);
  const [pendingRequestIds, setPendingRequestIds] = useState(["req-1", "req-2"]);
  const [shortlistedCandidateIds, setShortlistedCandidateIds] = useState(["orbit-1111"]);
  const [savedCandidateIds, setSavedCandidateIds] = useState(["orbit-1111"]);
  const [searchQuery, setSearchQuery] = useState("");
  const [savedResumes, setSavedResumes] = useState([]);
  const [settingsState, setSettingsState] = useState({
    publicProfileVisible: true,
    showTotalPointsPublicly: true,
    recruiterDiscoveryEnabled: true,
    emailNotifications: true,
    assessmentReminders: true,
  });

  const activeRankingUserId =
    currentUser.role === "Professional"
      ? PROFESSIONAL_PROFILE.user_id
      : studentProfile.user_id;

  const refreshBackendRanking = useCallback(async (userId = activeRankingUserId) => {
    setBackendRankingLoading(true);
    setBackendRankingError(null);
    try {
      const res = await rankingApi.getUserPoints(userId);
      setBackendPointsDetail(res.data);
    } catch (err) {
      setBackendRankingError(err.message || "Unable to connect to Python ranking engine.");
    } finally {
      setBackendRankingLoading(false);
    }
  }, [activeRankingUserId]);

  useEffect(() => {
    refreshBackendRanking(activeRankingUserId);
  }, [activeRankingUserId, refreshBackendRanking]);

  // Derived directly from Python backend response (0 / null until loaded)
  const totalAccumulatedPoints = backendPointsDetail?.total_points ?? 0;
  const dynamicOverallRank = backendPointsDetail?.rank ?? null;
  const backendRankLabel = backendPointsDetail?.rank_label ?? null;
  const backendWhySummary = backendPointsDetail?.why ?? "";
  const backendBreakdown = backendPointsDetail?.breakdown ?? [];

  const pointsThisMonth = backendBreakdown
    .filter((tx) => tx.points > 0 && String(tx.event_date || "").startsWith("2026-12"))
    .reduce((sum, tx) => sum + Number(tx.points || 0), 0);

  function loginMock({ email, role = "Student" }) {
    const normalizedRole = role === "Recruiter" ? "Company" : role;
    const base = ROLE_PROFILES[normalizedRole] || STUDENT_PROFILE;
    const nextUser = {
      ...base,
      email: email || base.email,
    };
    setCurrentUser(nextUser);
    if (normalizedRole === "Student") {
      setStudentProfile((prev) => ({ ...prev, email: email || prev.email }));
    }
    setIsAuthenticated(true);
  }

  function registerMock({ name, email, role, headline, location, company }) {
    const normalizedRole = role === "Recruiter" ? "Company" : role;
    const base = ROLE_PROFILES[normalizedRole] || STUDENT_PROFILE;
    const initials = (name || base.name)
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");

    const nextUser = {
      ...base,
      name: name || base.name,
      initials: initials || base.initials,
      email: email || base.email,
      headline: headline || base.headline,
      location: location || base.location,
      company: company || base.company,
      role: normalizedRole,
    };
    setCurrentUser(nextUser);
    if (normalizedRole === "Student") {
      setStudentProfile((prev) => ({
        ...prev,
        name: nextUser.name,
        initials: nextUser.initials,
        email: nextUser.email,
        headline: nextUser.headline,
        location: nextUser.location,
      }));
    }
    setIsAuthenticated(true);
  }

  function switchDemoRole(role) {
    const normalized = role === "Recruiter" ? "Company" : role;
    setCurrentUser(ROLE_PROFILES[normalized] || STUDENT_PROFILE);
    setIsAuthenticated(true);
  }

  function logoutMock() {
    setIsAuthenticated(false);
  }

  function addPost({ content, postType, imageLabel = null }) {
    if (!content.trim()) return;
    const isStudent = currentUser.role === "Student";
    const pts = totalAccumulatedPoints;
    const rnk = dynamicOverallRank || 1;
    const newPost = {
      id: `post-${Date.now()}`,
      authorName: isStudent ? studentProfile.name : currentUser.name,
      authorInitials: isStudent ? studentProfile.initials : currentUser.initials,
      authorColor: isStudent ? studentProfile.avatarColor : currentUser.avatarColor,
      authorHeadline: isStudent ? studentProfile.headline : currentUser.headline,
      authorPoints: pts,
      authorRankNumber: rnk,
      authorRank: `TOTAL POINTS: ${pts.toLocaleString()} · OVERALL RANK: #${rnk}`,
      authorRole: currentUser.role,
      postType,
      timestamp: "Just now",
      content: content.trim(),
      imageLabel,
      likes: 0,
      liked: false,
      comments: [],
      shares: 0,
    };
    setPosts((prev) => [newPost, ...prev]);

    // Notify backend P4 zero-point post event (posts never earn points)
    rankingApi
      .recordEvent({
        user_id: activeRankingUserId,
        event_type: "post",
        title: `${postType} post`,
        status: "Verified",
        confidence: "good",
        source_ref: newPost.id,
        event_date: new Date().toISOString().slice(0, 10),
      })
      .then(() => refreshBackendRanking(activeRankingUserId))
      .catch(() => {});
  }

  function togglePostLike(postId) {
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              liked: !post.liked,
              likes: post.liked ? post.likes - 1 : post.likes + 1,
            }
          : post
      )
    );
  }

  function addPostComment(postId, text) {
    if (!text.trim()) return;
    const pts = totalAccumulatedPoints;
    const rnk = dynamicOverallRank || 1;
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: [
                ...post.comments,
                {
                  id: `c-${Date.now()}`,
                  author: currentUser.name,
                  rank: `${pts.toLocaleString()} pts · Rank #${rnk}`,
                  text: text.trim(),
                },
              ],
            }
          : post
      )
    );
  }

  function incrementPostShare(postId) {
    setPosts((prev) =>
      prev.map((post) => (post.id === postId ? { ...post, shares: post.shares + 1 } : post))
    );
  }

  function addAchievement(ach) {
    const newId = `ach-${Date.now()}`;
    const newAch = {
      ...ach,
      id: newId,
      status: "Pending",
      pointsAwarded: 0,
    };
    setStudentAchievements((prev) => [newAch, ...prev]);
    setEvidenceItems((prev) => [
      {
        id: `ev-${newId}`,
        title: ach.title,
        category: ach.category,
        relatedSkill: ach.category,
        submissionDate: ach.date || new Date().toISOString().slice(0, 10),
        status: "Pending Review",
        pointsAwarded: 0,
        details: ach.description,
      },
      ...prev,
    ]);

    rankingApi
      .recordEvent({
        user_id: studentProfile.user_id,
        event_type: "project",
        title: ach.title,
        status: "Pending",
        confidence: "provisional",
        source_ref: newId,
        event_date: ach.date || new Date().toISOString().slice(0, 10),
      })
      .then(() => refreshBackendRanking(studentProfile.user_id))
      .catch(() => {});
  }

  function addCertificate(cert) {
    const newId = `cert-${Date.now()}`;
    const newCert = {
      ...cert,
      id: newId,
      status: "Pending",
      pointsAwarded: 0,
    };
    setCertificates((prev) => [newCert, ...prev]);
    setEvidenceItems((prev) => [
      {
        id: `ev-${newId}`,
        title: cert.name,
        category: "Certificates",
        relatedSkill: cert.relatedSkill || "General",
        submissionDate: cert.issueDate || new Date().toISOString().slice(0, 10),
        status: "Pending Review",
        pointsAwarded: 0,
        details: `Issued by ${cert.issuer}. Uploaded certificate awaits review (does not auto-verify skill).`,
      },
      ...prev,
    ]);

    rankingApi
      .recordEvent({
        user_id: studentProfile.user_id,
        event_type: "certificate",
        skill_name: cert.relatedSkill || "sql",
        title: cert.name,
        status: "Pending",
        confidence: "provisional",
        source_ref: newId,
        event_date: cert.issueDate || new Date().toISOString().slice(0, 10),
      })
      .then(() => refreshBackendRanking(studentProfile.user_id))
      .catch(() => {});
  }

  function addCourse(course) {
    const newId = `course-${Date.now()}`;
    const newCourse = {
      ...course,
      id: newId,
      status: "Pending",
      pointsAwarded: 0,
    };
    setCourses((prev) => [newCourse, ...prev]);
    setEvidenceItems((prev) => [
      {
        id: `ev-${newId}`,
        title: course.name,
        category: "Courses",
        relatedSkill: course.skillsLearned?.[0] || "General",
        submissionDate: course.completionDate || new Date().toISOString().slice(0, 10),
        status: "Pending Review",
        pointsAwarded: 0,
        details: `Completed on ${course.platform}. Pending review.`,
      },
      ...prev,
    ]);

    rankingApi
      .recordEvent({
        user_id: studentProfile.user_id,
        event_type: "course_check",
        skill_name: course.skillsLearned?.[0] || "python",
        title: course.name,
        status: "Pending",
        confidence: "provisional",
        source_ref: newId,
        event_date: course.completionDate || new Date().toISOString().slice(0, 10),
      })
      .then(() => refreshBackendRanking(studentProfile.user_id))
      .catch(() => {});
  }

  function addOrUpdateProject(project) {
    if (project.id) {
      setProjects((prev) => prev.map((p) => (p.id === project.id ? project : p)));
    } else {
      const newId = `proj-${Date.now()}`;
      const newProj = {
        ...project,
        id: newId,
        status: "Under Review",
        pointsAwarded: 0,
        evidenceNote: "Submitted for project & repository verification.",
      };
      setProjects((prev) => [newProj, ...prev]);
      setEvidenceItems((prev) => [
        {
          id: `ev-${newId}`,
          title: project.title,
          category: "Projects",
          relatedSkill: project.technologies?.[0] || "Software Engineering",
          submissionDate: project.completionDate || new Date().toISOString().slice(0, 10),
          status: "Under Assessment",
          pointsAwarded: 0,
          details: project.individualContribution || project.description,
        },
        ...prev,
      ]);

      rankingApi
        .recordEvent({
          user_id: studentProfile.user_id,
          event_type: "project",
          skill_name: project.technologies?.[0] || "python",
          title: project.title,
          status: "Pending",
          confidence: "provisional",
          source_ref: newId,
          event_date: project.completionDate || new Date().toISOString().slice(0, 10),
        })
        .then(() => refreshBackendRanking(studentProfile.user_id))
        .catch(() => {});
    }
  }

  function deleteProject(projectId) {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
  }

  function connectPlatform(platformId, username) {
    if (!username.trim()) return;
    setPlatforms((prev) =>
      prev.map((plat) =>
        plat.id === platformId
          ? {
              ...plat,
              username: username.trim(),
              connected: true,
              lastSynced: "Just now (Mock Sync)",
            }
          : plat
      )
    );
  }

  function disconnectPlatform(platformId) {
    setPlatforms((prev) =>
      prev.map((plat) =>
        plat.id === platformId
          ? {
              ...plat,
              connected: false,
              lastSynced: null,
            }
          : plat
      )
    );
  }

  function postRecruiterJob(job) {
    setRecruiterJobs((prev) => [
      {
        ...job,
        id: `job-${Date.now()}`,
        company: "Meridian Cloud Systems",
        companyInitials: "MC",
        companyColor: "#0A66C2",
        posted: "Just now",
      },
      ...prev,
    ]);
  }

  function toggleSaveJob(jobId) {
    setSavedJobIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
  }

  function applyToJob(jobId) {
    setAppliedJobIds((prev) => (prev.includes(jobId) ? prev : [...prev, jobId]));
  }

  function toggleConnect(personId) {
    setConnectedIds((prev) =>
      prev.includes(personId) ? prev.filter((id) => id !== personId) : [...prev, personId]
    );
  }

  function toggleFollow(personId) {
    setFollowingIds((prev) =>
      prev.includes(personId) ? prev.filter((id) => id !== personId) : [...prev, personId]
    );
  }

  function respondToRequest(requestId) {
    setPendingRequestIds((prev) => prev.filter((id) => id !== requestId));
  }

  function toggleShortlistCandidate(candidateId) {
    setShortlistedCandidateIds((prev) =>
      prev.includes(candidateId)
        ? prev.filter((id) => id !== candidateId)
        : [...prev, candidateId]
    );
  }

  function toggleSaveCandidate(candidateId) {
    setSavedCandidateIds((prev) =>
      prev.includes(candidateId)
        ? prev.filter((id) => id !== candidateId)
        : [...prev, candidateId]
    );
  }

  function addMockCredential(cred) {
    setCredentials((prev) => [cred, ...prev]);
  }

  function saveResumeSnapshot(snapshot) {
    setSavedResumes((prev) => [{ ...snapshot, savedAt: new Date().toLocaleTimeString() }, ...prev]);
  }

  function updateSettings(partial) {
    setSettingsState((prev) => ({ ...prev, ...partial }));
  }

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        currentUser,
        setCurrentUser,
        studentProfile,
        setStudentProfile,
        loginMock,
        registerMock,
        switchDemoRole,
        logoutMock,
        posts,
        addPost,
        togglePostLike,
        addPostComment,
        incrementPostShare,
        credentials,
        addMockCredential,
        certificates,
        addCertificate,
        courses,
        addCourse,
        projects,
        addOrUpdateProject,
        deleteProject,
        platforms,
        connectPlatform,
        disconnectPlatform,
        evidenceItems,
        studentAchievements,
        addAchievement,
        backendPointsDetail,
        backendRankingLoading,
        backendRankingError,
        refreshBackendRanking,
        pointsTransactions: backendBreakdown,
        totalAccumulatedPoints,
        dynamicOverallRank,
        backendRankLabel,
        backendWhySummary,
        pointsThisMonth,
        scoringRules,
        setScoringRules,
        recruiterJobs,
        postRecruiterJob,
        savedJobIds,
        toggleSaveJob,
        appliedJobIds,
        applyToJob,
        connectedIds,
        toggleConnect,
        followingIds,
        toggleFollow,
        pendingRequestIds,
        respondToRequest,
        shortlistedCandidateIds,
        toggleShortlistCandidate,
        savedCandidateIds,
        toggleSaveCandidate,
        searchQuery,
        setSearchQuery,
        savedResumes,
        saveResumeSnapshot,
        settingsState,
        updateSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
