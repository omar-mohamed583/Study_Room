import type { MetaFunction } from "react-router";
import DashboardPage from "~/components/ui/dashboard-page/DashboardPage";

export const meta: MetaFunction = () => [{ title: "Study Planner - Exams" }];

export default function Exams() {
  return <DashboardPage type="exams" />;
}
