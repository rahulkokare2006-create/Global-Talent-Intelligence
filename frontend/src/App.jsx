import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import StudentDashboardPage from "./pages/StudentDashboardPage";
import StudentProfilePage from "./pages/StudentProfilePage";
import ProfessionalProfilePage from "./pages/ProfessionalProfilePage";
import ProfessionalPage from "./modules/professional/ProfessionalPage";
import AssessmentPage from "./modules/assessment/AssessmentPage";
import CredentialsPage from "./pages/CredentialsPage";
import CredentialVerifyPage from "./pages/CredentialVerifyPage";
import RankingPage from "./modules/ranking/RankingPage";
import RecruitmentPage from "./modules/recruitment/RecruitmentPage";
import JobDetailPage from "./pages/JobDetailPage";
import NetworkPage from "./pages/NetworkPage";
import CompanyDashboardPage from "./pages/CompanyDashboardPage";
import CareerRoadmapPage from "./pages/CareerRoadmapPage";

export default function App() {
  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col bg-[#F3F2EF] text-[#191919]">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/dashboard" element={<StudentDashboardPage />} />
            <Route path="/profile" element={<StudentProfilePage />} />
            <Route path="/profile/professional" element={<ProfessionalProfilePage />} />
            <Route path="/professional" element={<ProfessionalPage />} />
            <Route path="/assessments" element={<AssessmentPage />} />
            <Route path="/credentials" element={<CredentialsPage />} />
            <Route path="/credentials/verify" element={<CredentialVerifyPage />} />
            <Route path="/credentials/verify/:credentialId" element={<CredentialVerifyPage />} />
            <Route path="/leaderboard" element={<RankingPage />} />
            <Route path="/jobs" element={<RecruitmentPage />} />
            <Route path="/jobs/:jobId" element={<JobDetailPage />} />
            <Route path="/network" element={<NetworkPage />} />
            <Route path="/company" element={<CompanyDashboardPage />} />
            <Route path="/roadmap" element={<CareerRoadmapPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}
