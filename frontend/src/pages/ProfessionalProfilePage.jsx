import ProfileView from "../components/ProfileView";
import { PROFESSIONAL_PROFILE } from "../data/users";

export default function ProfessionalProfilePage() {
  return <ProfileView initialProfile={PROFESSIONAL_PROFILE} isProfessional />;
}
