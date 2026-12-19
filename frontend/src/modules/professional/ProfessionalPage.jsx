import ModuleStatusCard from "../../components/ModuleStatusCard";

/**
 * Developer 3 Workspace: Professional Profile & Portfolio Module.
 */
export default function ProfessionalPage({ activeUser }) {
  return (
    <ModuleStatusCard
      title="Professional Profiles & Portfolios"
      owner="Developer 3"
      apiPrefix="/api/v1/professional"
      backendFolder="professional/"
      frontendFile="frontend/src/modules/professional/ProfessionalPage.jsx"
      activeUser={activeUser}
      description="Build candidate profiles, work experience, certifications, portfolios, and verified skills linked to user_id."
    />
  );
}
