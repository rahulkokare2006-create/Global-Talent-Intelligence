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
import { authService, rankingApi, socialService, studentService } from "../api/services";
import { AUTH_TOKEN_KEY } from "../api/client";

const AuthContext = createContext(null);
const AUTH_STORAGE_KEY = "credentia_auth_user";

const DEMO_PROFESSIONAL_USER = {
  ...PROFESSIONAL_PROFILE,
  user_id: "55555555-5555-4555-8555-555555555555",
  email: "professional@gti.local",
  full_name: "Meera Deshmukh (Test Professional)",
};

const ROLE_PROFILES = {
  Student: STUDENT_PROFILE,
  Professional: DEMO_PROFESSIONAL_USER,
  Company: COMPANY_USER,
  Recruiter: COMPANY_USER,
};

function mapBackendUserToUiUser(apiUser) {
  const uiRole =
    apiUser.ui_role ||
    (apiUser.role === "professional"
      ? "Professional"
      : apiUser.role === "recruiter"
        ? "Company"
        : "Student");
  const base = ROLE_PROFILES[uiRole] || STUDENT_PROFILE;
  const name = apiUser.full_name || base.name;
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
  return {
    ...base,
    user_id: apiUser.user_id,
    email: apiUser.email,
    name,
    full_name: name,
    initials: initials || base.initials,
    role: uiRole,
    backendRole: apiUser.role,
  };
}

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return Boolean(localStorage.getItem(AUTH_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    return STUDENT_PROFILE;
  });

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
      ? currentUser.user_id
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

  function persistUiUser(nextUser) {
    setCurrentUser(nextUser);
    setIsAuthenticated(true);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // ignore storage errors
    }
    if (nextUser.role === "Student") {
      setStudentProfile((prev) => ({
        ...prev,
        user_id: nextUser.user_id,
        name: nextUser.name,
        initials: nextUser.initials,
        email: nextUser.email,
      }));
    }
  }

  function persistToken(token) {
    try {
      if (token) {
        localStorage.setItem(AUTH_TOKEN_KEY, token);
      }
    } catch {
      // ignore storage errors
    }
  }

  async function loginWithBackend({ email, password }) {
    const res = await authService.login({ email, password });
    persistToken(res.data?.access_token);
    const uiUser = mapBackendUserToUiUser(res.data);
    persistUiUser(uiUser);
    return uiUser;
  }

  async function registerWithBackend(payload) {
    const res = await authService.register(payload);
    persistToken(res.data?.access_token);
    const uiUser = mapBackendUserToUiUser(res.data);
    persistUiUser(uiUser);
    return uiUser;
  }

  function loginMock({ email, role = "Student" }) {
    const normalizedRole = role === "Recruiter" ? "Company" : role;
    const base = ROLE_PROFILES[normalizedRole] || STUDENT_PROFILE;
    persistUiUser({
      ...base,
      email: email || base.email,
    });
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

    persistUiUser({
      ...base,
      name: name || base.name,
      initials: initials || base.initials,
      email: email || base.email,
      headline: headline || base.headline,
      location: location || base.location,
      company: company || base.company,
      role: normalizedRole,
    });
  }

  async function switchDemoRole(role) {
    const normalized = role === "Recruiter" ? "Company" : role;
    const demoEmailMap = {
      Student: "candidate1@gti.local",
      Professional: "professional@gti.local",
      Company: "recruiter@gti.local",
    };
    const email = demoEmailMap[normalized];
    if (email) {
      try {
        await loginWithBackend({ email, password: "demo-password" });
        return;
      } catch {
        // fallback below
      }
    }
    persistUiUser(ROLE_PROFILES[normalized] || STUDENT_PROFILE);
  }

  function logoutMock() {
    setIsAuthenticated(false);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem(AUTH_TOKEN_KEY);
    } catch {
      // ignore storage errors
    }
  }

  function mapBackendPostToUi(p) {
    const initials = (p.author_name || "CM")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
    const pts = Number(p.author_points || 0);
    const rnk = p.author_rank || 1;
    const roleLabel =
      p.author_role === "professional"
        ? "Professional"
        : p.author_role === "recruiter"
          ? "Company"
          : "Student";
    return {
      id: p.post_id,
      authorId: p.author_id,
      authorName: p.author_name,
      authorInitials: initials || "CM",
      authorColor:
        roleLabel === "Professional" ? "#1E40AF" : roleLabel === "Company" ? "#0F766E" : "#0A66C2",
      authorHeadline: p.author_headline || roleLabel,
      authorPoints: pts,
      authorRankNumber: rnk,
      authorRank: `TOTAL POINTS: ${pts.toLocaleString()} · OVERALL RANK: #${rnk}`,
      authorRole: roleLabel,
      postType: p.post_type || "general",
      timestamp: p.created_at ? new Date(p.created_at).toLocaleDateString() : "Recent",
      content: p.content,
      imageUrl: p.image_url || "",
      externalUrl: p.external_url || "",
      likes: p.likes_count || 0,
      liked: Boolean(p.liked_by_me),
      comments: (p.comments || []).map((c) => ({
        id: c.comment_id,
        author: c.author_name,
        rank: c.author_role === "professional" ? "Professional" : "Student",
        text: c.content,
      })),
      shares: 0,
    };
  }

  useEffect(() => {
    let cancelled = false;
    socialService
      .getFeed()
      .then((res) => {
        if (!cancelled && Array.isArray(res?.data) && res.data.length > 0) {
          setPosts(res.data.map(mapBackendPostToUi));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentUser?.user_id, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || currentUser?.role !== "Student" || !currentUser?.user_id) return;
    let cancelled = false;
    studentService
      .getProfile(currentUser.user_id)
      .then((res) => {
        if (cancelled || !res?.data) return;
        const d = res.data;
        setStudentProfile((prev) => ({
          ...prev,
          user_id: d.user_id,
          name: d.full_name || prev.name,
          email: d.email || prev.email,
          headline: d.headline || prev.headline,
          about: d.about || prev.about,
          location: d.location || prev.location,
          college: d.college || prev.college,
          degree: d.degree || prev.degree,
          graduationYear: d.graduation_year || prev.graduationYear,
          education: Array.isArray(d.education) && d.education.length ? d.education : prev.education,
          experience: Array.isArray(d.experience) && d.experience.length ? d.experience : prev.experience,
          linkedinUrl: d.external_links?.linkedin || prev.linkedinUrl,
        }));
        const items = d.items || [];
        if (items.length > 0) {
          const certs = items.filter((i) => i.item_type === "certificate").map((i) => ({
            id: i.item_id,
            name: i.title,
            issuer: i.issuer_or_org,
            issueDate: i.date_label,
            credentialId: i.credential_id,
            url: i.external_url,
            fileUrl: i.file_url,
            status: i.verification_status,
            points: i.points_awarded,
          }));
          const crs = items.filter((i) => i.item_type === "course").map((i) => ({
            id: i.item_id,
            name: i.title,
            platform: i.issuer_or_org,
            completionDate: i.date_label,
            skills: i.skills || [],
            url: i.external_url,
            fileUrl: i.file_url,
            status: i.verification_status,
            points: i.points_awarded,
          }));
          const prjs = items.filter((i) => i.item_type === "project").map((i) => ({
            id: i.item_id,
            title: i.title,
            description: i.description,
            technologies: i.skills || [],
            githubUrl: i.external_url,
            demoUrl: i.demo_url,
            fileUrl: i.file_url,
            status: i.verification_status,
            points: i.points_awarded,
          }));
          const achs = items.filter((i) => i.item_type === "achievement").map((i) => ({
            id: i.item_id,
            title: i.title,
            category: i.category,
            organizer: i.issuer_or_org,
            date: i.date_label,
            description: i.description,
            fileUrl: i.file_url,
            status: i.verification_status,
            points: i.points_awarded,
          }));
          if (certs.length) setCertificates(certs);
          if (crs.length) setCourses(crs);
          if (prjs.length) setProjects(prjs);
          if (achs.length) setStudentAchievements(achs);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, currentUser?.role, currentUser?.user_id]);

  async function addPost({ content, postType, imageLabel = null, imageUrl = "", externalUrl = "" }) {
    if (!content.trim()) return;
    try {
      const res = await socialService.createPost({
        post_type: postType || "general",
        content: content.trim(),
        image_url: imageUrl,
        external_url: externalUrl,
      });
      if (res?.data) {
        setPosts((prev) => [mapBackendPostToUi(res.data), ...prev]);
        return;
      }
    } catch {
      // fallback optimistic below if unauthenticated
    }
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
  }

  async function togglePostLike(postId) {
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
    try {
      await socialService.toggleLike(postId);
    } catch {
      // ignore if offline
    }
  }

  async function addPostComment(postId, text) {
    if (!text.trim()) return;
    try {
      const res = await socialService.addComment(postId, text.trim());
      if (res?.data) {
        setPosts((prev) =>
          prev.map((post) =>
            post.id === postId
              ? {
                  ...post,
                  comments: [
                    ...post.comments,
                    {
                      id: res.data.comment_id,
                      author: res.data.author_name,
                      rank: res.data.author_role === "professional" ? "Professional" : "Student",
                      text: res.data.content,
                    },
                  ],
                }
              : post
          )
        );
        return;
      }
    } catch {
      // ignore
    }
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
        loginWithBackend,
        registerWithBackend,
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
