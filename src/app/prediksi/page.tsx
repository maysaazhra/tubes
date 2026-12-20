"use client";

import { useMbg } from "../../context/MbgContext";
import { PrediksiPage } from "../../components/pages/PrediksiPage";
import mbgData from "../../data/mbg_data.json";

export default function PrediksiRoute() {
  const { predictionHistory, addPredictionHistory } = useMbg();

  return (
    <PrediksiPage
      sekolahList={mbgData.sekolah_list}
      rateLookup={mbgData.rate_lookup}
      bestModelName={mbgData.metadata.best_model}
      history={predictionHistory}
      onSaveHistory={addPredictionHistory}
    />
  );
}
