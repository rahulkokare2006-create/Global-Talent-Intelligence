import ModuleStatusCard from "../../components/ModuleStatusCard";

/**
 * Developer 4 Workspace: Recruitment & Matching Pipeline Module.
 */
export default function RecruitmentPage({ activeUser }) {
  return (
    <ModuleStatusCard
      title="Recruitment & Matching Pipeline"
      owner="Developer 4"
      apiPrefix="/api/v1/recruitment"
      backendFolder="recruitment/"
      frontendFile="frontend/src/modules/recruitment/RecruitmentPage.jsx"
      activeUser={activeUser}
      description="Build job postings, candidate-to-role matching, shortlisting, and hiring pipeline tracking."
    />
  );
}
