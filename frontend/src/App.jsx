import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import StudentDashboardPage from "./pages/StudentDashboardPage";
import StudentProfilePage from "./pages/StudentProfilePage";
import PublicStudentProfilePage from "./pages/PublicStudentProfilePage";
import ProfessionalPage from "./modules/professional/ProfessionalPage";
import CertificatesCoursesPage from "./pages/CertificatesCoursesPage";
import ProjectsPage from "./pages/ProjectsPage";
import DeveloperPlatformsPage from "./pages/DeveloperPlatformsPage";
import EvidenceCentrePage from "./pages/EvidenceCentrePage";
import AchievementsPage from "./pages/AchievementsPage";
import PointsHistoryPage from "./pages/PointsHistoryPage";
import SettingsPage from "./pages/SettingsPage";
import SearchPage from "./pages/SearchPage";
import ResumeBuilderPage from "./pages/ResumeBuilderPage";
import AssessmentPage from "./modules/assessment/AssessmentPage";
import CredentialsPage from "./pages/CredentialsPage";
import CredentialVerifyPage from "./pages/CredentialVerifyPage";
import RankingPage from "./modules/ranking/RankingPage";
import RecruitmentPage from "./modules/recruitment/RecruitmentPage";
import JobDetailPage from "./pages/JobDetailPage";
import NetworkPage from "./pages/NetworkPage";
import CompanyDashboardPage from "./pages/CompanyDashboardPage";
import CareerRoadmapPage from "./pages/CareerRoadmapPage";
import SocialFeedPage from "./pages/SocialFeedPage";

function getHomePathForRole(role) {
  if (role === "Professional") return "/professional";
  if (role === "Company" || role === "Recruiter") return "/company";
  return "/dashboard";
}

function RequireRole({ allowedRoles, children }) {
  const { isAuthenticated, currentUser } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  const role = currentUser?.role === "Recruiter" ? "Company" : currentUser?.role || "Student";
  if (!allowedRoles.includes(role)) {
    return <Navigate to={getHomePathForRole(role)} replace />;
  }
  return children;
}

function ProfessionalRouteShell() {
  const { currentUser } = useAuth();
  return <ProfessionalPage activeUser={currentUser} />;
}

export default function App() {
  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col bg-[#F3F2EF] text-[#191919]">
        <Navbar />
        <main className="flex-1">
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Student routes */}
            <Route path="/dashboard" element={<RequireRole allowedRoles={["Student"]}><StudentDashboardPage /></RequireRole>} />
            <Route path="/profile" element={<RequireRole allowedRoles={["Student"]}><StudentProfilePage /></RequireRole>} />
            <Route path="/achievements" element={<RequireRole allowedRoles={["Student"]}><AchievementsPage /></RequireRole>} />
            <Route path="/points" element={<RequireRole allowedRoles={["Student"]}><PointsHistoryPage /></RequireRole>} />
            <Route path="/certificates" element={<RequireRole allowedRoles={["Student"]}><CertificatesCoursesPage /></RequireRole>} />
            <Route path="/projects" element={<RequireRole allowedRoles={["Student"]}><ProjectsPage /></RequireRole>} />
            <Route path="/platforms" element={<RequireRole allowedRoles={["Student"]}><DeveloperPlatformsPage /></RequireRole>} />
            <Route path="/evidence" element={<RequireRole allowedRoles={["Student"]}><EvidenceCentrePage /></RequireRole>} />
            <Route path="/resume-builder" element={<RequireRole allowedRoles={["Student"]}><ResumeBuilderPage /></RequireRole>} />
            <Route path="/assessments" element={<RequireRole allowedRoles={["Student"]}><AssessmentPage /></RequireRole>} />
            <Route path="/credentials" element={<RequireRole allowedRoles={["Student"]}><CredentialsPage /></RequireRole>} />
            <Route path="/credentials/verify" element={<RequireRole allowedRoles={["Student", "Company"]}><CredentialVerifyPage /></RequireRole>} />
            <Route path="/credentials/verify/:credentialId" element={<RequireRole allowedRoles={["Student", "Company"]}><CredentialVerifyPage /></RequireRole>} />
            <Route path="/leaderboard" element={<RequireRole allowedRoles={["Student"]}><RankingPage /></RequireRole>} />
            <Route path="/jobs" element={<RequireRole allowedRoles={["Student"]}><RecruitmentPage /></RequireRole>} />
            <Route path="/jobs/:jobId" element={<RequireRole allowedRoles={["Student"]}><JobDetailPage /></RequireRole>} />
            <Route path="/network" element={<RequireRole allowedRoles={["Student", "Professional"]}><NetworkPage /></RequireRole>} />
            <Route path="/roadmap" element={<RequireRole allowedRoles={["Student"]}><CareerRoadmapPage /></RequireRole>} />
            <Route path="/search" element={<RequireRole allowedRoles={["Student"]}><SearchPage /></RequireRole>} />

            {/* Professional routes */}
            <Route path="/professional" element={<RequireRole allowedRoles={["Professional"]}><ProfessionalRouteShell /></RequireRole>} />
            <Route path="/professional/dashboard" element={<Navigate to="/professional" replace />} />
            <Route path="/profile/professional" element={<Navigate to="/professional" replace />} />

            {/* Company / Recruiter routes */}
            <Route path="/company" element={<RequireRole allowedRoles={["Company"]}><CompanyDashboardPage /></RequireRole>} />
            <Route path="/recruiter/students/:studentId" element={<RequireRole allowedRoles={["Company"]}><PublicStudentProfilePage /></RequireRole>} />

            {/* Shared authenticated routes */}
            <Route path="/feed" element={<RequireRole allowedRoles={["Student", "Professional", "Company"]}><SocialFeedPage /></RequireRole>} />
            <Route path="/students/:studentId" element={<RequireRole allowedRoles={["Student", "Professional", "Company"]}><PublicStudentProfilePage /></RequireRole>} />
            <Route path="/settings" element={<RequireRole allowedRoles={["Student", "Professional", "Company"]}><SettingsPage /></RequireRole>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}
