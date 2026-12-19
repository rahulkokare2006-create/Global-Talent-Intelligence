import ProfileView from "../components/ProfileView";
import { STUDENT_PROFILE } from "../data/users";

export default function StudentProfilePage() {
  return <ProfileView initialProfile={STUDENT_PROFILE} isProfessional={false} />;
}
