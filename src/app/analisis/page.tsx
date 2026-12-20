"use client";

import { useMbg } from "../../context/MbgContext";
import { AnalisisPage } from "../../components/pages/AnalisisPage";
import mbgData from "../../data/mbg_data.json";

export default function AnalisisRoute() {
  const { activeDataset } = useMbg();

  return (
    <AnalisisPage
      records={activeDataset.records}
      metricsComparison={mbgData.metrics_comparison}
      featureImportance={mbgData.feature_importance}
      descriptiveStats={mbgData.descriptive_stats}
    />
  );
}
