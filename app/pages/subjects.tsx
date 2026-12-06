import DashboardPage from "~/components/ui/dashboard-page/DashboardPage";
import CreateEventForm from "~/components/ui/dashboard-page/Create Event Form/CreateEventForm";

export default function Subjects() {
  return (
    <DashboardPage
      type="subjects"
      form={<CreateEventForm type="subjects" />}
    />
  );
}
