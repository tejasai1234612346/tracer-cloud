import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
} from 'recharts';
import { format } from 'date-fns';
import { MetricPoint } from '../lib/utils/metricsInsights';
import { rollingAvg } from '../lib/utils/metricsInsights';

interface TimelineChartProps {
  points: MetricPoint[];
  showCpu: boolean;
  showMem: boolean;
  showGpu: boolean;
  showAvg: boolean;
  comparePrev: boolean;
  prevPoints?: MetricPoint[];
  peakEvents: Array<{ ts: string; metric: 'cpu' | 'gpu'; value: number }>;
}

const TimelineChart: React.FC<TimelineChartProps> = ({
  points,
  showCpu,
  showMem,
  showGpu,
  showAvg,
  comparePrev,
  prevPoints,
  peakEvents
}) => {
  // Transform data for Recharts
  const chartData = useMemo(() => {
    if (!points.length) return [];

    // Calculate rolling averages if needed
    const cpuValues = points.map(p => p.cpu);
    const memValues = points.map(p => p.mem);
    const gpuValues = points.map(p => p.gpu || 0);

    const cpuAvg = showAvg ? rollingAvg(cpuValues, 7) : [];
    const memAvg = showAvg ? rollingAvg(memValues, 7) : [];
    const gpuAvg = showAvg ? rollingAvg(gpuValues, 7) : [];

    // Transform previous period data if comparing
    const prevData = comparePrev && prevPoints ? prevPoints.map(p => ({
      ts: p.ts,
      prevCpu: p.cpu,
      prevMem: p.mem,
      prevGpu: p.gpu
    })) : [];

    return points.map((point, index) => {
      const baseData = {
        ts: point.ts,
        timestamp: format(new Date(point.ts), 'HH:mm'),
        date: format(new Date(point.ts), 'MMM d'),
        cpu: showCpu ? point.cpu : undefined,
        mem: showMem ? point.mem : undefined,
        gpu: showGpu && point.gpu !== undefined ? point.gpu : undefined,
        cpuAvg: showAvg && cpuAvg[index] !== undefined ? cpuAvg[index] : undefined,
        memAvg: showAvg && memAvg[index] !== undefined ? memAvg[index] : undefined,
        gpuAvg: showAvg && gpuAvg[index] !== undefined ? gpuAvg[index] : undefined,
      };

      // Add previous period data if comparing
      if (comparePrev && prevData[index]) {
        return {
          ...baseData,
          prevCpu: prevData[index].prevCpu,
          prevMem: prevData[index].prevMem,
          prevGpu: prevData[index].prevGpu,
        };
      }

      return baseData;
    });
  }, [points, showCpu, showMem, showGpu, showAvg, comparePrev, prevPoints]);

  // Create spike annotations
  const spikeAnnotations = useMemo(() => {
    return peakEvents.map(event => {
      const pointIndex = points.findIndex(p => p.ts === event.ts);
      if (pointIndex === -1) return null;
      
      return {
        x: pointIndex,
        y: event.value,
        fill: event.metric === 'cpu' ? '#3182ce' : '#d69e2e',
        stroke: event.metric === 'cpu' ? '#1e40af' : '#a16207',
        strokeWidth: 2,
        r: 4,
      };
    }).filter(Boolean);
  }, [peakEvents, points]);

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: { ts: string }; color: string; name: string; value: number }> }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      
      return (
        <div style={{
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '8px',
          padding: '12px',
          color: 'white',
          fontSize: '12px'
        }}>
          <p style={{ margin: '0 0 8px 0', fontWeight: 'bold' }}>
            {format(new Date(data.ts), 'MMM d, HH:mm:ss')}
          </p>
          {payload.map((entry, index) => (
            <p key={index} style={{ 
              margin: '4px 0', 
              color: entry.color,
              display: 'flex',
              justifyContent: 'space-between',
              gap: '16px'
            }}>
              <span>{entry.name}:</span>
              <span>{entry.value?.toFixed(1)}%</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Custom legend
  const CustomLegend = ({ payload }: { payload?: Array<{ value: string; color: string }> }) => {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        gap: '16px', 
        marginBottom: '16px',
        flexWrap: 'wrap'
      }}>
        {payload?.map((entry, index) => (
          <div
            key={index}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              padding: '4px 8px',
              borderRadius: '4px',
              backgroundColor: entry.color + '20',
              border: `1px solid ${entry.color}`,
            }}
          >
            <div
              style={{
                width: '12px',
                height: '12px',
                backgroundColor: entry.color,
                borderRadius: '2px'
              }}
            />
            <span style={{ fontSize: '12px', fontWeight: '500' }}>
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <ResponsiveContainer width="100%" height={500}>
      <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 0, 0, 0.1)" />
        
        {/* Reference areas for idle and high usage */}
        <ReferenceArea y1={0} y2={10} fill="rgba(59, 130, 246, 0.1)" stroke="rgba(59, 130, 246, 0.3)" />
        <ReferenceArea y1={80} y2={100} fill="rgba(239, 68, 68, 0.1)" stroke="rgba(239, 68, 68, 0.3)" />
        
        {/* Reference line at 50% */}
        <ReferenceLine y={50} stroke="rgba(0, 0, 0, 0.2)" strokeDasharray="3 3" />
        
        <XAxis
          dataKey="timestamp"
          tick={{ fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        
        <YAxis
          domain={[0, 100]}
          tick={{ fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `${value}%`}
        />
        
        <Tooltip content={<CustomTooltip />} />
        <Legend content={<CustomLegend />} />
        
        {/* CPU line */}
        {showCpu && (
          <Line
            type="monotone"
            dataKey="cpu"
            stroke="#3182ce"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 6, stroke: '#1e40af', strokeWidth: 2 }}
            name="CPU"
          />
        )}
        
        {/* CPU rolling average */}
        {showCpu && showAvg && (
          <Line
            type="monotone"
            dataKey="cpuAvg"
            stroke="#3182ce"
            strokeWidth={1}
            strokeDasharray="5 5"
            dot={false}
            name="CPU (7pt avg)"
          />
        )}
        
        {/* Memory line */}
        {showMem && (
          <Line
            type="monotone"
            dataKey="mem"
            stroke="#38a169"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 6, stroke: '#166534', strokeWidth: 2 }}
            name="Memory"
          />
        )}
        
        {/* Memory rolling average */}
        {showMem && showAvg && (
          <Line
            type="monotone"
            dataKey="memAvg"
            stroke="#38a169"
            strokeWidth={1}
            strokeDasharray="5 5"
            dot={false}
            name="Memory (7pt avg)"
          />
        )}
        
        {/* GPU line */}
        {showGpu && (
          <Line
            type="monotone"
            dataKey="gpu"
            stroke="#d69e2e"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 6, stroke: '#a16207', strokeWidth: 2 }}
            name="GPU"
          />
        )}
        
        {/* GPU rolling average */}
        {showGpu && showAvg && (
          <Line
            type="monotone"
            dataKey="gpuAvg"
            stroke="#d69e2e"
            strokeWidth={1}
            strokeDasharray="5 5"
            dot={false}
            name="GPU (7pt avg)"
          />
        )}
        
        {/* Previous period comparison (CPU only) */}
        {comparePrev && prevPoints && (
          <Line
            type="monotone"
            dataKey="prevCpu"
            stroke="#9ca3af"
            strokeWidth={1}
            strokeDasharray="3 3"
            dot={false}
            name="Previous CPU"
          />
        )}
        
        {/* Spike annotations */}
        {spikeAnnotations.map((annotation, index) => (
          annotation && (
          <ReferenceDot
            key={index}
            x={annotation.x}
            y={annotation.y}
            r={annotation.r}
            fill={annotation.fill}
            stroke={annotation.stroke}
            strokeWidth={annotation.strokeWidth}
          />
          )
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
};

export default TimelineChart; 