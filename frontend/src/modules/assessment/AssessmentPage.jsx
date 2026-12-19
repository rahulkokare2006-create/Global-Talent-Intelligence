import ModuleStatusCard from "../../components/ModuleStatusCard";

/**
 * Developer 1 Workspace: Skill Assessment & Verification Module.
 */
export default function AssessmentPage({ activeUser }) {
  return (
    <ModuleStatusCard
      title="Skill Assessment & Verification"
      owner="Developer 1"
      apiPrefix="/api/v1/assessment"
      backendFolder="assessment/"
      frontendFile="frontend/src/modules/assessment/AssessmentPage.jsx"
      activeUser={activeUser}
      description="Build skill tests, question banks, submission grading, and verification badges tied to the shared user_id."
    />
  );
}
