import React from "react";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import { sendAnalyticsEvent } from "../../utils/google-analytics";

function FilteringMode({ filteringMode, setFilteringMode }) {
  const handleFilteringModeChange = (event) => {
    const newMode = event.target.value;
    setFilteringMode(newMode);

    sendAnalyticsEvent("filtering_mode_interacted", {
      action: "Select",
      label: "Filtering Mode Selected",
      value: newMode,
    });
  };

  return (
    <FormControl sx={{ width: "200px" }}>
      <InputLabel id="filtering-mode-label">Filtering Mode</InputLabel>
      <Select
        labelId="filtering-mode-label"
        id="filtering-mode-select"
        value={filteringMode}
        label="Filtering Mode"
        onChange={handleFilteringModeChange}
      >
        <MenuItem value="activity">Activity</MenuItem>
        <MenuItem value="completion">Completion</MenuItem>
      </Select>
    </FormControl>
  );
}

export default FilteringMode;
