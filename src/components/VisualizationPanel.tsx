import React, { useState, useEffect, useMemo } from 'react';
import { 
  Play, Pause, FastForward, DollarSign, TrendingUp, TrendingDown, 
  Calendar, Clock, Target, BrainCircuit, BarChart2, Activity 
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { DataPoint } from '../data/mockData';
import CandlestickChart from './CandlestickChart';
import { useAgentData } from '../hooks/useAgentData';

// Fonction utilitaire pour formater strictement les devises avec 2 décimales
const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

// Composant d'infobulle personnalisé (Tooltip)
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#0a0a0a] border border-gray-800 p-4 rounded-lg shadow-2xl max-w-xs z-50">
        <p className="text-gray-400 font-mono text-xs mb-2">{label}</p>
        <div className="flex justify-between items-end mb-1">
          <p className="text-sm text-gray-500 font-mono">Capital:</p>
          <p className="text-white font-mono font-bold">{formatCurrency(data.capital)}</p>
        </div>
        <div className="flex justify-between items-end">
          <p className="text-sm text-gray-500 font-mono">P&L:</p>
          <p className={`text-lg font-bold font-mono ${data.pnlValue >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
            {data.pnlValue > 0 ? '+' : ''}{formatCurrency(data.pnlValue)} ({data.perf > 0 ? '+' : ''}{data.perf.toFixed(2)}%)
          </p>
        </div>
        
        {data.order && (
          <div className={`mt-3 p-3 rounded border ${data.order === 'buy' ? 'bg-neon-green/10 border-neon-green/30' : 'bg-neon-red/10 border-neon-red/30'}`}>
            <p className={`font-bold text-sm uppercase ${data.order === 'buy' ? 'text-neon-green' : 'text-neon-red'}`}>
              {data.order === 'buy' ? '▲' : '▼'} {data.actionText}
            </p>
            <p className="text-gray-300 text-xs mt-1 leading-tight">{data.reason}</p>
            <p className="text-gray-500 text-[10px] mt-2 uppercase font-mono">Cliquez pour analyser</p>
          </div>
        )}
      </div>
    );
  }
  return null;
};

// Forme personnalisée pour les points du graphique (Triangles d'achat/vente interactifs)
const CustomDot = (props: any) => {
  const { cx, cy, payload, onClick } = props;
  
  if (!payload.order) {
    return <circle key={`dot-${payload.index}`} cx={cx} cy={cy} r={0} fill="none" />;
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onClick) onClick(payload);
  };

  if (payload.order === 'buy') {
    return (
      <g key={`dot-${payload.index}`} onClick={handleClick} className="cursor-pointer hover:scale-125 transition-transform" style={{ transformOrigin: `${cx}px ${cy}px` }}>
        <polygon 
          points={`${cx},${cy-12} ${cx-10},${cy+10} ${cx+10},${cy+10}`} 
          fill="#00ff00" 
          stroke="#050505" 
          strokeWidth={2} 
          style={{ filter: 'drop-shadow(0px 0px 8px rgba(0,255,0,0.9))' }}
        />
      </g>
    );
  }
  
  if (payload.order === 'sell') {
    return (
      <g key={`dot-${payload.index}`} onClick={handleClick} className="cursor-pointer hover:scale-125 transition-transform" style={{ transformOrigin: `${cx}px ${cy}px` }}>
        <polygon 
          points={`${cx},${cy+12} ${cx-10},${cy-10} ${cx+10},${cy-10}`} 
          fill="#ff003c" 
          stroke="#050505" 
          strokeWidth={2}
          style={{ filter: 'drop-shadow(0px 0px 8px rgba(255,0,60,0.9))' }}
        />
      </g>
    );
  }
  
  return <circle key={`dot-${payload.index}`} cx={cx} cy={cy} r={0} fill="none" />;
};

export default function VisualizationPanel() {
  const { 
    currentData: data, 
    currentIndex, 
    setCurrentIndex, 
    isPlaying, 
    setIsPlaying, 
    speed, 
    setSpeed 
  } = useAgentData();
  
  // States pour le filtrage par date
  const [startDate, setStartDate] = useState(data[0].timestamp);
  const [endDate, setEndDate] = useState(data[data.length - 1].timestamp);
  
  // State pour l'ordre sélectionné (Analyse détaillée)
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  
  const [chartType, setChartType] = useState<'pnl' | 'candlestick'>('pnl');
  const [selectedAsset, setSelectedAsset] = useState<string>('BTC');
  const [timeframe, setTimeframe] = useState<'1s' | '1m' | '5m' | '15m' | '1h'>('1m');

  // Extract unique assets from the data for the asset selector
  const availableAssets = useMemo(() => {
    const assets = new Set<string>();
    data.forEach(d => {
      if (d.marketData) {
        Object.keys(d.marketData).forEach(asset => assets.add(asset));
      }
    });
    return Array.from(assets).sort();
  }, [data]);

  // Ensure selected asset is valid when available assets change
  useEffect(() => {
    if (availableAssets.length > 0 && !availableAssets.includes(selectedAsset)) {
      setSelectedAsset(availableAssets[0]);
    }
  }, [availableAssets, selectedAsset]);

  // Filtrage des données en fonction des dates sélectionnées
  const filteredData = useMemo(() => {
    return data.filter(item => {
      return item.timestamp >= startDate && item.timestamp <= endDate;
    });
  }, [data, startDate, endDate]);

  // Réinitialiser le curseur si les données filtrées changent et que le curseur est hors limites
  useEffect(() => {
    if (filteredData.length > 0) {
      const minIndex = filteredData[0].index;
      const maxIndex = filteredData[filteredData.length - 1].index;
      if (currentIndex < minIndex || currentIndex > maxIndex) {
        setCurrentIndex(maxIndex);
      }
    }
  }, [filteredData, currentIndex, setCurrentIndex]);

  // Les données visibles sur le graphique s'arrêtent au currentIndex
  const visibleData = filteredData.filter(d => d.index <= currentIndex);
  
  const currentData = data[currentIndex] || data[0];
  const currentPerf = currentData?.perf || 0;
  const currentCapital = currentData?.capital || 150000;
  const pnlAmount = currentData?.pnlValue || 0;

  // Logique du Replay (Time Slider)
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying && filteredData.length > 0) {
      interval = setInterval(() => {
        setCurrentIndex((prev) => {
          const maxIndex = filteredData[filteredData.length - 1].index;
          if (prev >= maxIndex) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 1000 / speed);
    }
    return () => clearInterval(interval);
  }, [isPlaying, speed, filteredData, setCurrentIndex]);

  // Calcul du décalage du dégradé pour que la ligne 0% sépare le vert du rouge
  const gradientOffset = useMemo(() => {
    if (filteredData.length === 0) return 0;
    const dataMax = Math.max(...filteredData.map((i) => i.perf));
    const dataMin = Math.min(...filteredData.map((i) => i.perf));
    if (dataMax === 0 && dataMin === 0) return 1; // Ligne plate à 0
    if (dataMax <= 0) return 0;
    if (dataMin >= 0) return 1;
    return dataMax / (dataMax - dataMin);
  }, [filteredData]);

  const handleOrderClick = (orderData: any) => {
    setSelectedOrder(orderData);
  };

  const aggregatedCandles = useMemo(() => {
    if (chartType !== 'candlestick') return { data: [], markers: [] };
    
    const timeframeMs = {
      '1s': 1000,
      '1m': 60000,
      '5m': 300000,
      '15m': 900000,
      '1h': 3600000
    }[timeframe];

    const candles: Record<number, any> = {};
    const markers: any[] = [];

    visibleData.forEach(d => {
      const ts = new Date(d.timestamp).getTime();
      const bucket = Math.floor(ts / timeframeMs) * timeframeMs;
      const price = d.marketData?.[selectedAsset]?.close;
      
      if (price === undefined) return;

      if (!candles[bucket]) {
        candles[bucket] = {
          time: bucket / 1000,
          open: price,
          high: price,
          low: price,
          close: price,
        };
      } else {
        candles[bucket].high = Math.max(candles[bucket].high, price);
        candles[bucket].low = Math.min(candles[bucket].low, price);
        candles[bucket].close = price;
      }

      if (d.order) {
        markers.push({
          time: bucket / 1000,
          position: d.order === 'buy' ? 'belowBar' : 'aboveBar',
          color: d.order === 'buy' ? '#00FF00' : '#FF0000',
          shape: d.order === 'buy' ? 'arrowUp' : 'arrowDown',
          text: d.actionText || (d.order === 'buy' ? 'BUY' : 'SELL'),
        });
      }
    });

    return {
      data: Object.values(candles).sort((a: any, b: any) => a.time - b.time),
      markers
    };
  }, [visibleData, selectedAsset, timeframe, chartType]);

  return (
    <div className="flex flex-col h-full gap-4 pb-10">
      
      {/* Indicateurs P&L */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-5 flex items-center gap-5">
          <div className="w-14 h-14 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center">
            <DollarSign className="w-7 h-7 text-blue-500" />
          </div>
          <div>
            <div className="text-sm text-gray-500 uppercase tracking-wider font-mono mb-1">Capital Total</div>
            <div className="text-3xl font-bold text-white font-mono">
              {formatCurrency(currentCapital)}
            </div>
          </div>
        </div>
        
        <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-5 flex items-center gap-5">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center border ${currentPerf >= 0 ? 'bg-neon-green/10 border-neon-green/30' : 'bg-neon-red/10 border-neon-red/30'}`}>
            {currentPerf >= 0 ? <TrendingUp className="w-7 h-7 text-neon-green" /> : <TrendingDown className="w-7 h-7 text-neon-red" />}
          </div>
          <div>
            <div className="text-sm text-gray-500 uppercase tracking-wider font-mono mb-1">P&L Actuel</div>
            <div className={`text-3xl font-bold font-mono ${pnlAmount >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
              {pnlAmount > 0 ? '+' : ''}{formatCurrency(pnlAmount)} 
              <span className="text-lg ml-2 opacity-80">({currentPerf > 0 ? '+' : ''}{currentPerf.toFixed(2)}%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filtres de Période (Calendrier) */}
      <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-4 flex flex-col md:flex-row items-center gap-4 justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-neon-green" />
          <h2 className="text-lg font-bold text-white">Période d'Analyse</h2>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-500 uppercase font-mono">Début</label>
            <input 
              type="datetime-local" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-[#111] border border-gray-800 rounded px-3 py-1.5 text-sm text-white font-mono focus:border-neon-green outline-none transition-colors"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-500 uppercase font-mono">Fin</label>
            <input 
              type="datetime-local" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-[#111] border border-gray-800 rounded px-3 py-1.5 text-sm text-white font-mono focus:border-neon-green outline-none transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Contrôles du Replay */}
      <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-4 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FastForward className="w-5 h-5 text-neon-green" />
            Time Replay Controls
          </h2>
          <div className="flex items-center gap-2 bg-[#111] p-1 rounded-lg border border-gray-800">
            <button 
              onClick={() => setSpeed(1)} 
              className={`px-3 py-1 text-xs font-bold rounded ${speed === 1 ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-gray-300'}`}
            >
              1x
            </button>
            <button 
              onClick={() => setSpeed(4)} 
              className={`px-3 py-1 text-xs font-bold rounded ${speed === 4 ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-gray-300'}`}
            >
              4x
            </button>
            <button 
              onClick={() => setSpeed(10)} 
              className={`px-3 py-1 text-xs font-bold rounded ${speed === 10 ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-gray-300'}`}
            >
              10x
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            disabled={filteredData.length === 0}
            className="w-12 h-12 rounded-full bg-neon-green/10 border border-neon-green text-neon-green flex items-center justify-center hover:bg-neon-green/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-1" />}
          </button>
          
          <div className="flex-1 flex flex-col gap-1">
            <input
              type="range"
              min={filteredData.length > 0 ? filteredData[0].index : 0}
              max={filteredData.length > 0 ? filteredData[filteredData.length - 1].index : 0}
              value={currentIndex}
              onChange={(e) => {
                setCurrentIndex(parseInt(e.target.value));
                setIsPlaying(false);
              }}
              disabled={filteredData.length === 0}
              className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-neon-green disabled:opacity-50"
            />
            <div className="flex justify-between text-xs text-gray-500 font-mono mt-1">
              <span>{filteredData.length > 0 ? filteredData[0].time : '--:--'}</span>
              <span className="text-neon-green">{currentData ? currentData.time : '--:--'}</span>
              <span>{filteredData.length > 0 ? filteredData[filteredData.length - 1].time : '--:--'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Zone du Graphique */}
      <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-4 w-full h-[550px] flex flex-col">
        
        {/* Chart Header / Toggles */}
        <div className="flex items-center justify-between mb-4 border-b border-gray-800 pb-4">
          <div className="flex gap-2">
            <button 
              onClick={() => setChartType('pnl')}
              className={`px-4 py-2 rounded-lg font-mono text-sm flex items-center gap-2 transition-colors ${chartType === 'pnl' ? 'bg-neon-green/10 text-neon-green border border-neon-green/30' : 'bg-[#111] text-gray-500 border border-gray-800 hover:text-gray-300'}`}
            >
              <Activity className="w-4 h-4" />
              Portfolio P&L
            </button>
            <button 
              onClick={() => setChartType('candlestick')}
              className={`px-4 py-2 rounded-lg font-mono text-sm flex items-center gap-2 transition-colors ${chartType === 'candlestick' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30' : 'bg-[#111] text-gray-500 border border-gray-800 hover:text-gray-300'}`}
            >
              <BarChart2 className="w-4 h-4" />
              Market Price (OHLC)
            </button>
          </div>
          
          {chartType === 'candlestick' && (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 font-mono uppercase">Timeframe:</span>
                <select 
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value as any)}
                  className="bg-[#111] border border-gray-800 rounded px-3 py-1.5 text-sm text-white font-mono focus:border-blue-500 outline-none transition-colors"
                >
                  <option value="1s">1s</option>
                  <option value="1m">1m</option>
                  <option value="5m">5m</option>
                  <option value="15m">15m</option>
                  <option value="1h">1h</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 font-mono uppercase">Asset:</span>
                <select 
                  value={selectedAsset}
                  onChange={(e) => setSelectedAsset(e.target.value)}
                  className="bg-[#111] border border-gray-800 rounded px-3 py-1.5 text-sm text-white font-mono focus:border-blue-500 outline-none transition-colors"
                >
                  {availableAssets.map(asset => (
                    <option key={asset} value={asset}>{asset}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 min-h-0">
          {filteredData.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-gray-500 font-mono">
              Aucune donnée pour la période sélectionnée.
            </div>
          ) : chartType === 'pnl' ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleData} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="splitColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset={gradientOffset} stopColor="#00ff00" stopOpacity={0.4} />
                    <stop offset={gradientOffset} stopColor="#ff003c" stopOpacity={0.4} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis 
                  dataKey="time" 
                  stroke="#4b5563" 
                  tick={{ fill: '#6b7280', fontSize: 12, fontFamily: 'monospace' }} 
                  minTickGap={30}
                />
                <YAxis 
                  stroke="#4b5563" 
                  tick={{ fill: '#6b7280', fontSize: 12, fontFamily: 'monospace' }}
                  tickFormatter={(val) => `${val > 0 ? '+' : ''}${val.toFixed(2)}%`}
                  domain={['dataMin - 1', 'dataMax + 1']}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#4b5563', strokeWidth: 1, strokeDasharray: '4 4' }} />
                
                <ReferenceLine y={0} stroke="#4b5563" strokeDasharray="3 3" />
                
                <Area 
                  type="monotone" 
                  dataKey="perf" 
                  stroke="url(#splitColor)" 
                  strokeWidth={2}
                  fill="url(#splitColor)" 
                  isAnimationActive={false}
                  dot={(props: any) => {
                    const { cx, cy, payload } = props;
                    if (payload && payload.order) {
                      return <CustomDot key={`dot-${payload.index}`} cx={cx} cy={cy} payload={payload} onClick={handleOrderClick} />;
                    }
                    return <circle key={`dot-${payload?.index || Math.random()}`} cx={cx} cy={cy} r={0} fill="none" />;
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex-1 w-full min-h-[400px]">
              <CandlestickChart 
                data={aggregatedCandles.data}
                markers={aggregatedCandles.markers}
                height={400}
              />
            </div>
          )}
        </div>
      </div>

      {/* Panneau de Détails Interactif */}
      <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-5">
        <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
          <BrainCircuit className="w-5 h-5 text-neon-green" />
          Analyse Détaillée de l'Ordre
        </h2>
        
        {!selectedOrder ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-500 border border-dashed border-gray-800 rounded-lg bg-[#111]/50">
            <Target className="w-8 h-8 mb-3 opacity-50" />
            <p className="font-mono text-sm">Cliquez sur un ordre du graphique (triangle) pour voir les détails</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-[#111] p-4 rounded-lg border border-gray-800 flex flex-col justify-center">
              <span className="text-xs text-gray-500 uppercase font-mono mb-1">Actif</span>
              <span className="text-2xl font-bold text-white tracking-wider">{selectedOrder.asset}</span>
            </div>
            <div className="bg-[#111] p-4 rounded-lg border border-gray-800 flex flex-col justify-center">
              <span className="text-xs text-gray-500 uppercase font-mono mb-1">Heure d'exécution</span>
              <span className="text-xl font-mono text-gray-300 flex items-center gap-2">
                <Clock className="w-5 h-5 text-neon-green" />
                {selectedOrder.time}
              </span>
            </div>
            <div className="bg-[#111] p-4 rounded-lg border border-gray-800 flex flex-col justify-center">
              <span className="text-xs text-gray-500 uppercase font-mono mb-1">Impact P&L</span>
              <span className={`text-2xl font-bold font-mono ${selectedOrder.perf >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
                {selectedOrder.perf > 0 ? '+' : ''}{selectedOrder.perf.toFixed(2)}%
              </span>
            </div>
            <div className="md:col-span-4 bg-[#111] p-5 rounded-lg border border-gray-800 border-l-4 border-l-neon-green">
              <span className="text-xs text-neon-green uppercase font-mono mb-3 block">Raisonnement de l'IA (Grok)</span>
              <p className="text-gray-300 leading-relaxed text-sm md:text-base">
                {selectedOrder.detailedReasoning}
              </p>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
