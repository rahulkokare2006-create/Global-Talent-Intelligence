import { createContext, useContext, useState } from "react";
import { COMPANY_USER, PROFESSIONAL_PROFILE, STUDENT_PROFILE } from "../data/users";
import { INITIAL_POSTS } from "../data/posts";
import { INITIAL_CREDENTIALS } from "../data/credentials";

const AuthContext = createContext(null);

const ROLE_PROFILES = {
  Student: STUDENT_PROFILE,
  Professional: PROFESSIONAL_PROFILE,
  Company: COMPANY_USER,
};

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [currentUser, setCurrentUser] = useState(STUDENT_PROFILE);
  const [posts, setPosts] = useState(INITIAL_POSTS);
  const [credentials, setCredentials] = useState(INITIAL_CREDENTIALS);
  const [savedJobIds, setSavedJobIds] = useState(["job-101"]);
  const [appliedJobIds, setAppliedJobIds] = useState([]);
  const [connectedIds, setConnectedIds] = useState(["net-1"]);
  const [followingIds, setFollowingIds] = useState(["net-2"]);
  const [pendingRequestIds, setPendingRequestIds] = useState(["req-1", "req-2"]);
  const [shortlistedCandidateIds, setShortlistedCandidateIds] = useState(["cand-2"]);
  const [searchQuery, setSearchQuery] = useState("");

  function loginMock({ email, role = "Student" }) {
    const base = ROLE_PROFILES[role] || STUDENT_PROFILE;
    setCurrentUser({
      ...base,
      email: email || base.email,
    });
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

    setCurrentUser({
      ...base,
      name: name || base.name,
      initials: initials || base.initials,
      email: email || base.email,
      headline: headline || base.headline,
      location: location || base.location,
      company: company || base.company,
      role,
    });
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

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        currentUser,
        setCurrentUser,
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
