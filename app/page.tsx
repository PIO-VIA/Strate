import { ALL_PARTS } from "@/content";
import { CourseHome } from "@/components/lesson/CourseHome";

export default function HomePage() {
  return <CourseHome parts={ALL_PARTS} />;
}
