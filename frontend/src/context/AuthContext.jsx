import { createContext, useContext, useState } from "react";
import { COMPANY_USER, PROFESSIONAL_PROFILE, STUDENT_PROFILE } from "../data/users";
import { INITIAL_POSTS } from "../data/posts";
import { INITIAL_CREDENTIALS } from "../data/credentials";
import {
  INITIAL_CERTIFICATES,
  INITIAL_COURSES,
  INITIAL_DEVELOPER_PLATFORMS,
  INITIAL_EVIDENCE_ITEMS,
  INITIAL_PROJECTS,
} from "../data/evidence";

const AuthContext = createContext(null);

const ROLE_PROFILES = {
  Student: STUDENT_PROFILE,
  Professional: PROFESSIONAL_PROFILE,
  Company: COMPANY_USER,
};

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(STUDENT_PROFILE);

  // Editable Student Profile (13 sections A-M)
  const [studentProfile, setStudentProfile] = useState({
    ...STUDENT_PROFILE,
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
      { id: "cp-2", platform: "LeetCode", handle: "aarav_k99", url: "https://leetcode.com" },
    ],
  });

  const [posts, setPosts] = useState(INITIAL_POSTS);
  const [credentials, setCredentials] = useState(INITIAL_CREDENTIALS);
  const [certificates, setCertificates] = useState(INITIAL_CERTIFICATES);
  const [courses, setCourses] = useState(INITIAL_COURSES);
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [platforms, setPlatforms] = useState(INITIAL_DEVELOPER_PLATFORMS);
  const [evidenceItems, setEvidenceItems] = useState(INITIAL_EVIDENCE_ITEMS);

  const [savedJobIds, setSavedJobIds] = useState(["job-101"]);
  const [appliedJobIds, setAppliedJobIds] = useState([]);
  const [connectedIds, setConnectedIds] = useState(["net-1"]);
  const [followingIds, setFollowingIds] = useState(["net-2"]);
  const [pendingRequestIds, setPendingRequestIds] = useState(["req-1", "req-2"]);
  const [shortlistedCandidateIds, setShortlistedCandidateIds] = useState(["cand-2"]);
  const [searchQuery, setSearchQuery] = useState("");
  const [savedResumes, setSavedResumes] = useState([]);

  function loginMock({ email, role = "Student" }) {
    const base = ROLE_PROFILES[role] || STUDENT_PROFILE;
    const nextUser = {
      ...base,
      email: email || base.email,
    };
    setCurrentUser(nextUser);
    if (role === "Student") {
      setStudentProfile((prev) => ({ ...prev, email: email || prev.email }));
    }
    setIsAuthenticated(true);
  }

  function registerMock({ name, email, role, headline, location, company }) {
    const base = ROLE_PROFILES[role] || STUDENT_PROFILE;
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
      role,
    };
    setCurrentUser(nextUser);
    if (role === "Student") {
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
    setCurrentUser(ROLE_PROFILES[role] || STUDENT_PROFILE);
    setIsAuthenticated(true);
  }

  function logoutMock() {
    setIsAuthenticated(false);
  }

  function addPost({ content, postType }) {
    if (!content.trim()) return;
    const newPost = {
      id: `post-${Date.now()}`,
      authorName: currentUser.name,
      authorInitials: currentUser.initials,
      authorColor: currentUser.avatarColor,
      authorHeadline: currentUser.headline,
      authorRank: currentUser.credentiaRank
        ? `Credentia Rank #${currentUser.credentiaRank} · ${currentUser.rankTier}`
        : "Verified Company Account",
      authorRole: currentUser.role,
      postType,
      timestamp: "Just now",
      content: content.trim(),
      imageLabel: null,
      likes: 0,
      liked: false,
      comments: [],
      shares: 0,
    };
    setPosts((prev) => [newPost, ...prev]);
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
                  rank: currentUser.credentiaRank ? `Rank #${currentUser.credentiaRank}` : "Company",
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

  function addCertificate(cert) {
    const newCert = {
      ...cert,
      id: `cert-${Date.now()}`,
      status: "Pending",
    };
    setCertificates((prev) => [newCert, ...prev]);
    setEvidenceItems((prev) => [
      {
        id: `ev-${Date.now()}`,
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
  }

  function addCourse(course) {
    const newCourse = {
      ...course,
      id: `course-${Date.now()}`,
      status: "Pending",
    };
    setCourses((prev) => [newCourse, ...prev]);
    setEvidenceItems((prev) => [
      {
        id: `ev-${Date.now()}`,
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
  }

  function addOrUpdateProject(project) {
    if (project.id) {
      setProjects((prev) => prev.map((p) => (p.id === project.id ? project : p)));
    } else {
      const newProj = {
        ...project,
        id: `proj-${Date.now()}`,
        status: "Under Review",
        evidenceNote: "Submitted for project & repository verification.",
      };
      setProjects((prev) => [newProj, ...prev]);
      setEvidenceItems((prev) => [
        {
          id: `ev-${Date.now()}`,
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

  function addMockCredential(cred) {
    setCredentials((prev) => [cred, ...prev]);
  }

  function saveResumeSnapshot(snapshot) {
    setSavedResumes((prev) => [{ ...snapshot, savedAt: new Date().toLocaleTimeString() }, ...prev]);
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
        searchQuery,
        setSearchQuery,
        savedResumes,
        saveResumeSnapshot,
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
