import React, { useEffect, useRef } from 'react';
import { createChart, ColorType, IChartApi, ISeriesApi } from 'lightweight-charts';

interface CandlestickData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

interface MarkerData {
  time: string;
  position: 'aboveBar' | 'belowBar';
  color: string;
  shape: 'arrowUp' | 'arrowDown';
  text: string;
}

interface CandlestickChartProps {
  data: CandlestickData[];
  markers?: MarkerData[];
  height?: number;
}

export default function CandlestickChart({ data, markers = [], height = 400 }: CandlestickChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#9ca3af', // gray-400
      },
      grid: {
        vertLines: { color: '#1f2937' }, // gray-800
        horzLines: { color: '#1f2937' },
      },
      width: chartContainerRef.current.clientWidth || 600,
      height: chartContainerRef.current.clientHeight || height || 400,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        borderColor: '#374151', // gray-700
      },
      rightPriceScale: {
        borderColor: '#374151',
      },
    });

    const candlestickSeries = chart.addCandlestickSeries({
      upColor: '#00ff00', // neon-green
      downColor: '#ff003c', // neon-red
      borderVisible: false,
      wickUpColor: '#00ff00',
      wickDownColor: '#ff003c',
    });

    chartRef.current = chart;
    seriesRef.current = candlestickSeries;

    const resizeObserver = new ResizeObserver(entries => {
      if (entries.length === 0 || entries[0].target !== chartContainerRef.current) {
        return;
      }
      const newRect = entries[0].contentRect;
      if (newRect.width > 0 && newRect.height > 0) {
        chart.applyOptions({ width: newRect.width, height: newRect.height });
      }
    });

    resizeObserver.observe(chartContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
    };
  }, [height]);

  useEffect(() => {
    if (seriesRef.current && data.length > 0) {
      try {
        // lightweight-charts requires strictly ascending time data without duplicates
        // We filter out any potential duplicates just in case
        let uniqueData = data.filter((v, i, a) => a.findIndex(t => (t.time === v.time)) === i);
        
        // Filter out invalid times
        uniqueData = uniqueData.filter(v => {
          const t = typeof v.time === 'string' ? new Date(v.time).getTime() : v.time;
          return !isNaN(t as number);
        });
        
        // Sort by time to ensure strictly ascending order
        uniqueData.sort((a, b) => {
          const tA = typeof a.time === 'string' ? new Date(a.time).getTime() : a.time as number;
          const tB = typeof b.time === 'string' ? new Date(b.time).getTime() : b.time as number;
          return tA - tB;
        });
        
        seriesRef.current.setData(uniqueData);
        
        if (markers && markers.length > 0) {
          // Sort markers by time as well
          let sortedMarkers = [...markers].filter(m => {
            const t = typeof m.time === 'string' ? new Date(m.time).getTime() : m.time;
            return !isNaN(t as number);
          });
          sortedMarkers.sort((a, b) => {
            const tA = typeof a.time === 'string' ? new Date(a.time).getTime() : a.time as number;
            const tB = typeof b.time === 'string' ? new Date(b.time).getTime() : b.time as number;
            return tA - tB;
          });
          seriesRef.current.setMarkers(sortedMarkers);
        } else {
          seriesRef.current.setMarkers([]);
        }
      } catch (error) {
        console.error("Error setting candlestick data:", error);
      }
    }
  }, [data, markers]);

  return <div ref={chartContainerRef} className="w-full h-full min-h-[400px]" />;
}
