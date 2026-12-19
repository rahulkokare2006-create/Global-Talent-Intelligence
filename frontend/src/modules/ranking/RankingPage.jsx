import ModuleStatusCard from "../../components/ModuleStatusCard";

/**
 * Developer 2 Workspace: Talent Ranking & Scoring Intelligence Module.
 */
export default function RankingPage({ activeUser }) {
  return (
    <ModuleStatusCard
      title="Talent Ranking & Intelligence"
      owner="Developer 2"
      apiPrefix="/api/v1/ranking"
      backendFolder="ranking/"
      frontendFile="frontend/src/modules/ranking/RankingPage.jsx"
      activeUser={activeUser}
      description="Build composite talent scoring, candidate leaderboards, percentile calculations, and skill benchmarks."
    />
  );
}
