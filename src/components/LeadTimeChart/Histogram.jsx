/**
 * Histogram — гистограмма Lead Time (Cycle Time).
 * Requirements: performance — completeHistogramData and percentiles memoized;
 * count lookup by leadTime via map O(maxDay) instead of find per day.
 */
import React, { useState, useEffect, useMemo } from 'react';
import { BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar, ReferenceLine } from 'recharts';
import CustomTooltip from './CustomTooltip';
import { calculateXPercentile } from '../../utils/utils';

function Histogram({ histogramData }) {
  const maxDay = useMemo(
    () =>
      histogramData.length > 0 ? Math.max(...histogramData.map((data) => data.leadTime)) : 0,
    [histogramData]
  );

  const completeHistogramData = useMemo(() => {
    const countByDay = new Map();
    histogramData.forEach((item) => countByDay.set(item.leadTime, item.count));
    return Array.from({ length: maxDay + 1 }, (_, day) => ({
      days: day + 1,
      count: countByDay.get(day + 1) ?? 0,
    }));
  }, [histogramData, maxDay]);

  const { percentile95X, percentile50X } = useMemo(() => ({
    percentile95X: calculateXPercentile(completeHistogramData, 95),
    percentile50X: calculateXPercentile(completeHistogramData, 50),
  }), [completeHistogramData]);

  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const chartWidth = windowWidth - 50;

  return (
    <div>
      <h3>Cycle Time Histogram</h3>

      <BarChart
        width={chartWidth}
        height={300}
        data={completeHistogramData}
        margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="2 2" stroke="rgba(0, 0, 0, 0.1)" />
        <XAxis dataKey="days" label={{ value: 'Cycle Time (days)', position: 'bottom' }} />
        <YAxis
          width={40} // устанавливаем фиксированную ширину оси
          label={{
            value: 'Number of Issues',
            angle: -90,
            position: 'insideLeft',
            style: { fontSize: '10px', textAnchor: 'middle' },
          }}
        />
        <Tooltip content={<CustomTooltip histogramData={histogramData} />} />
        <Bar dataKey="count" fill="#8884d8" name="Number of Tasks" />
        <ReferenceLine
          x={percentile95X}
          stroke="red"
          label={{
            value: 'P95',
            angle: -90,
            position: 'top',
            style: { fontSize: '10px', textAnchor: 'end' },
          }}
        />
        {percentile50X > 1 && (
          <ReferenceLine
            x={percentile50X}
            stroke="blue"
            label={{
              value: 'P50',
              angle: -90,
              position: 'top',
              style: { fontSize: '10px', textAnchor: 'end' },
            }}
          />
        )}
      </BarChart>
    </div>
  );
}

export default Histogram;
