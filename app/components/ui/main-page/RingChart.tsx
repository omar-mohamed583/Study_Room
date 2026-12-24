import { useMemo } from "react";
import Ring from "~/components/charts/radial/ring";
import RingCenter from "~/components/charts/radial/ring-center";
import RingChart from "~/components/charts/radial/ring-chart";
import getEventsInSubj from "~/components/utils/getEventsInSubject";
import type { Subject } from "~/types/subjectTypes";
import EmptyState from "../global/EmptyState";

export default function RingChartComp({ subjects }: { subjects: Subject[] }) {
  const formattedData = useMemo(
    () =>
      subjects
        .map((subj, ind) => (subj ? getEventsInSubj(subj, ind) : null))
        .filter(
          (subj): subj is { label: string; value: number; maxValue: number; color: string } =>
            subj != null &&
            subj !== null &&
            Number.isFinite(subj.value) &&
            Number.isFinite(subj.maxValue),
        ),
    [subjects],
  );

  if (!formattedData || !formattedData?.length) return <EmptyState icon="subject" />;

  return (
    <RingChart
      data={formattedData}
      className="min-h-70"
    >
      {formattedData.map((item, index) => (
        <Ring
          key={item?.label ?? "no Name"}
          index={index}
        />
      ))}
      <RingCenter defaultLabel="Total Events" formatOptions={{style: "decimal"}} />
    </RingChart>
  );
}
