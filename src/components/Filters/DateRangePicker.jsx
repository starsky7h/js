/**
 * DateRangePicker — выбор диапазона дат с пресетами и двумя календарями.
 * Требования: тот же API, что и TimeframePicker (timeframeFrom/To, selectedTimeframe);
 * пресеты слева, два месяца календаря справа; даты в формате YYYY-MM-DD в контексте.
 */
import React, { useState, useCallback } from 'react';
import { format, parseISO, subDays, startOfMonth, endOfMonth, subMonths, startOfQuarter, endOfQuarter, subQuarters, startOfYear, endOfYear, subYears } from 'date-fns';
import DatePicker from 'react-datepicker';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import InputAdornment from '@mui/material/InputAdornment';
import Popover from '@mui/material/Popover';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import { sendAnalyticsEvent } from '../../utils/google-analytics';
import 'react-datepicker/dist/react-datepicker.css';
import './DateRangePicker.css';

const toDate = (str) => (str ? parseISO(str) : null);
const toISO = (d) => (d ? format(d, 'yyyy-MM-dd') : '');

const PRESETS = [
  { id: 'last_7', label: 'Last 7 days', getRange: () => ({ from: subDays(new Date(), 6), to: new Date() }) },
  { id: 'last_14', label: 'Last 14 days', getRange: () => ({ from: subDays(new Date(), 13), to: new Date() }) },
  { id: 'last_30', label: 'Last 30 days', getRange: () => ({ from: subDays(new Date(), 29), to: new Date() }) },
  { id: 'last_90', label: 'Last 90 days', getRange: () => ({ from: subDays(new Date(), 89), to: new Date() }) },
  { id: 'this_month', label: 'This month', getRange: () => ({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) }) },
  { id: 'last_month', label: 'Last month', getRange: () => ({ from: startOfMonth(subMonths(new Date(), 1)), to: endOfMonth(subMonths(new Date(), 1)) }) },
  { id: 'this_quarter', label: 'This quarter', getRange: () => ({ from: startOfQuarter(new Date()), to: endOfQuarter(new Date()) }) },
  { id: 'last_quarter', label: 'Last quarter', getRange: () => ({ from: startOfQuarter(subQuarters(new Date(), 1)), to: endOfQuarter(subQuarters(new Date(), 1)) }) },
  { id: 'this_year', label: 'This year', getRange: () => ({ from: startOfYear(new Date()), to: endOfYear(new Date()) }) },
  { id: 'last_year', label: 'Last year', getRange: () => ({ from: startOfYear(subYears(new Date(), 1)), to: endOfYear(subYears(new Date(), 1)) }) },
];

function DateRangePicker({
  timeframeFrom,
  setTimeframeFrom,
  timeframeTo,
  setTimeframeTo,
  selectedTimeframe,
  setSelectedTimeframe,
}) {
  const [anchorEl, setAnchorEl] = useState(null);
  const startDate = toDate(timeframeFrom);
  const endDate = toDate(timeframeTo);

  const open = Boolean(anchorEl);

  const handleOpen = (e) => {
    setAnchorEl(e.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const applyRange = useCallback((from, to) => {
    setTimeframeFrom(toISO(from));
    setTimeframeTo(toISO(to));
    setSelectedTimeframe('custom');
    sendAnalyticsEvent('timeframe_interacted', { action: 'DateRange', label: 'Range selected' });
  }, [setTimeframeFrom, setTimeframeTo, setSelectedTimeframe]);

  const handlePresetClick = (preset) => {
    const { from, to } = preset.getRange();
    applyRange(from, to);
  };

  const handleRangeChange = (update) => {
    const [from, to] = update;
    if (from) setTimeframeFrom(toISO(from));
    if (to !== undefined) setTimeframeTo(to ? toISO(to) : '');
    if (from || to) setSelectedTimeframe('custom');
  };

  const displayText = (timeframeFrom && timeframeTo)
    ? `${format(toDate(timeframeFrom), 'd MMM yyyy')} - ${format(toDate(timeframeTo), 'd MMM yyyy')}`
    : 'Select date range';

  return (
    <FormControl variant="outlined" sx={{ m: 1, minWidth: 220 }}>
      <InputLabel id="date-range-label" htmlFor="date-range-input" shrink>
        Date Range
      </InputLabel>
      <OutlinedInput
        id="date-range-input"
        label="Date Range"
        readOnly
        value={displayText}
        onClick={handleOpen}
        sx={{ cursor: 'pointer' }}
        inputProps={{
          readOnly: true,
          style: { cursor: 'pointer' },
          'aria-expanded': open,
          'aria-haspopup': 'dialog',
        }}
        endAdornment={
          <InputAdornment position="end">
            <CalendarMonthOutlined fontSize="small" sx={{ color: 'action.active' }} aria-hidden />
          </InputAdornment>
        }
      />
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        PaperProps={{ className: 'date-range-picker-popover' }}
      >
        <div className="date-range-picker-content">
          <div className="date-range-picker-presets">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="date-range-picker-preset"
                onClick={() => handlePresetClick(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div className="date-range-picker-calendars">
            <DatePicker
              selectsRange
              startDate={startDate}
              endDate={endDate}
              onChange={handleRangeChange}
              monthsShown={2}
              inline
              showMonthDropdown
              showYearDropdown
              dropdownMode="select"
              dateFormat="d MMM yyyy"
              className="date-range-picker-calendar"
            />
          </div>
        </div>
      </Popover>
    </FormControl>
  );
}

export default DateRangePicker;
