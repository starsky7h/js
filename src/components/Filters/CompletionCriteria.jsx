import React from "react";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import { sendAnalyticsEvent } from "../../utils/google-analytics";

function CompletionCriteria({ completionCriteria, setCompletionCriteria }) {
  const handleCompletionCriteriaChange = (event) => {
    const newCriteria = event.target.value;
    setCompletionCriteria(newCriteria);

    sendAnalyticsEvent("completion_criteria_interacted", {
      action: "Select",
      label: "Completion Criteria Selected",
      value: newCriteria,
    });
  };

  return (
    <FormControl sx={{ width: "200px" }}>
      <InputLabel id="completion-criteria-label">Completion Criteria</InputLabel>
      <Select
        labelId="completion-criteria-label"
        id="completion-criteria-select"
        value={completionCriteria}
        label="Completion Criteria"
        onChange={handleCompletionCriteriaChange}
      >
        <MenuItem value="first">First Column</MenuItem>
        <MenuItem value="last">Last Column</MenuItem>
        <MenuItem value="any">Any Column</MenuItem>
      </Select>
    </FormControl>
  );
}

export default CompletionCriteria;
