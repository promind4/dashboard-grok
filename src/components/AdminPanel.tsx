import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Server, Database, Activity, Play, Square, RefreshCw, AlertTriangle, TerminalSquare, Send, DollarSign, Briefcase, PieChart as PieChartIcon, Wallet, Plus, X, Target, TrendingDown, BarChart2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import { DataPoint, LogEntry } from '../data/mockData';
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

export default function AdminPanel() {
  const { 
    currentData: data, 
    currentIndex, 
    activeExchange, 
    setActiveExchange,
    strategy,
    setStrategy,
    userLogs,
    addUserLog
  } = useAgentData();

  const [isAuto, setIsAuto] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const logsContainerRef = useRef<HTMLDivElement>(null);
  const [isLiquidating, setIsLiquidating] = useState(false);
  const [isLiquidated, setIsLiquidated] = useState(false);
  const [closedPositions, setClosedPositions] = useState<string[]>([]);
  const [manualCashAdd, setManualCashAdd] = useState(0);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // States pour les connexions API
  const [apiConnections, setApiConnections] = useState<{name: string, type: string}[]>([
    { name: 'IBKR', type: 'stock' },
    { name: 'Binance', type: 'crypto' }
  ]);
  const [isAddingApi, setIsAddingApi] = useState(false);
  const [newApiName, setNewApiName] = useState('');
  const [newApiKey, setNewApiKey] = useState('');
  const [newApiSecret, setNewApiSecret] = useState('');

  const baseData = data[currentIndex] || data[data.length - 1];
  
  // Compute filtered data using useMemo to prepare for backend logic
  const { activePositions, globalHoldingsValue, holdingsValue, cash, capital, perf } = useMemo(() => {
    // Compute global active positions by filtering out closed ones
    const globalActivePositions = baseData.positions.filter(p => !closedPositions.includes(p.asset));
    
    // Compute the global holdings value
    const globalHoldings = globalActivePositions.reduce((sum, p) => sum + p.value, 0);
    
    // Compute filtered positions based on activeExchange
    const filteredPositions = globalActivePositions.filter(p => activeExchange === 'ALL' || p.exchange === activeExchange);
    
    // Compute the new holdings value (filtered)
    const filteredHoldings = filteredPositions.reduce((sum, p) => sum + p.value, 0);
    
    // Compute the new cash (global)
    const currentCash = baseData.cash + manualCashAdd;
    
    // Compute the new capital (global)
    const currentCapital = currentCash + globalHoldings;
    
    // Compute the new perf (global)
    const currentPerf = data.length > 0 ? ((currentCapital - data[0].capital) / data[0].capital) * 100 : 0;

    return {
      activePositions: filteredPositions,
      globalHoldingsValue: globalHoldings,
      holdingsValue: filteredHoldings,
      cash: currentCash,
      capital: currentCapital,
      perf: currentPerf
    };
  }, [baseData, closedPositions, activeExchange, manualCashAdd, data]);

  const currentData = isLiquidated ? {
    ...baseData,
    cash: baseData.capital,
    holdingsValue: 0,
    positions: [],
    capital: baseData.capital,
    perf: data.length > 0 ? ((baseData.capital - data[0].capital) / data[0].capital) * 100 : 0
  } : {
    ...baseData,
    cash,
    holdingsValue,
    positions: activePositions,
    capital,
    perf
  };
  
  // Récupération de tous les logs générés jusqu'à l'index actuel
  const systemLogs = data.slice(0, currentIndex + 1).flatMap(d => d.stepLogs || []);
  const allLogs = [...systemLogs, ...userLogs];

  // Auto-scroll logic isolated to the log container
  useEffect(() => {
    if (logsContainerRef.current) {
      const { scrollHeight, clientHeight, scrollTop } = logsContainerRef.current;
      // Only auto-scroll if we are already near the bottom
      const isNearBottom = scrollHeight - clientHeight - scrollTop < 100;
      if (isNearBottom) {
        logsContainerRef.current.scrollTop = scrollHeight;
      }
    }
  }, [allLogs.length, currentIndex]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const newLog: LogEntry = { time, tag: '[USER_DIRECTIVE]', msg: chatInput };
    
    addUserLog(newLog);
    setCommandHistory(prev => [...prev, chatInput]);
    setHistoryIndex(-1);
    setChatInput('');

    // Simulate AI response
    setTimeout(() => {
      addUserLog({
        time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        tag: '[SYSTEM]',
        msg: `Directive utilisateur reçue. Ajustement des paramètres de risque et mise à jour du System Prompt en cours...`
      });
      
      // Force scroll to bottom after AI response
      if (logsContainerRef.current) {
        logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
      }
    }, 1500);
    
    // Force scroll to bottom immediately after user sends message
    setTimeout(() => {
      if (logsContainerRef.current) {
        logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
      }
    }, 10);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const newIndex = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIndex);
        setChatInput(commandHistory[newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex !== -1) {
        const newIndex = historyIndex < commandHistory.length - 1 ? historyIndex + 1 : -1;
        setHistoryIndex(newIndex);
        setChatInput(newIndex === -1 ? '' : commandHistory[newIndex]);
      }
    }
  };

  const handleStrategyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStrategy = e.target.value;
    setStrategy(newStrategy);
    const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    addUserLog({
      time,
      tag: '[SYSTEM]',
      msg: `Stratégie mise à jour : ${newStrategy}. Paramètres de risque ajustés.`
    });
    
    setTimeout(() => {
      if (logsContainerRef.current) {
        logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
      }
    }, 10);
  };

  const handleAddApi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newApiName.trim()) return;
    
    setApiConnections(prev => [...prev, { name: newApiName, type: 'custom' }]);
    setIsAddingApi(false);
    setNewApiName('');
    setNewApiKey('');
    setNewApiSecret('');
    
    // Log the action
    const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    addUserLog({
      time,
      tag: '[SYSTEM]',
      msg: `Nouvelle connexion API ajoutée : ${newApiName}`
    });
  };

  const handleConfirmLiquidation = () => {
    setIsLiquidating(false);
    setIsLiquidated(true);
    setIsAuto(false);
    
    const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    addUserLog({
      time,
      tag: '[SYSTEM]',
      msg: 'LIQUIDATION TOTALE EXÉCUTÉE. Portefeuille sécurisé.'
    });
    
    setTimeout(() => {
      if (logsContainerRef.current) {
        logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
      }
    }, 10);
  };

  const handleClosePosition = (symbol: string, value: number) => {
    setClosedPositions(prev => [...prev, symbol]);
    setManualCashAdd(prev => prev + value);
    
    const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    addUserLog({
      time,
      tag: '[SYSTEM]',
      msg: `Position ${symbol} fermée manuellement. Cash mis à jour.`
    });
    
    setTimeout(() => {
      if (logsContainerRef.current) {
        logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
      }
    }, 10);
  };

  const getLogStyle = (log: LogEntry) => {
    if (log.msg.includes('LIQUIDATION TOTALE EXÉCUTÉE')) {
      return { tag: 'text-red-500 font-bold', text: 'text-red-500 font-bold', bg: 'bg-red-900/20 hover:bg-red-900/30 border-l-2 border-red-500' };
    }
    switch (log.tag) {
      case '[THOUGHT]': return { tag: 'text-cyan-400 font-bold', text: 'text-cyan-400/80', bg: 'hover:bg-cyan-900/10' };
      case '[TOOL_CALL]': return { tag: 'text-amber-400 font-bold', text: 'text-amber-400/80', bg: 'hover:bg-amber-900/10' };
      case '[ORDER]': return { tag: 'text-neon-green font-bold', text: 'text-neon-green', bg: 'bg-neon-green/5 hover:bg-neon-green/10 border-l-2 border-neon-green' };
      case '[REFLECTION]': return { tag: 'text-purple-400 font-bold', text: 'text-purple-400/90', bg: 'bg-purple-900/20 hover:bg-purple-900/30 border-l-2 border-purple-500' };
      case '[ERROR]': return { tag: 'text-neon-red font-bold', text: 'text-neon-red', bg: 'bg-neon-red/10 hover:bg-neon-red/20 border-l-2 border-neon-red' };
      case '[WARNING]': return { tag: 'text-yellow-400 font-bold', text: 'text-yellow-400/90', bg: 'hover:bg-yellow-900/10' };
      case '[MARKET_INFO]': return { tag: 'text-gray-500 font-bold', text: 'text-gray-400', bg: 'hover:bg-gray-900/30' };
      case '[USER_DIRECTIVE]': return { tag: 'text-fuchsia-400 font-bold', text: 'text-fuchsia-300 font-bold', bg: 'bg-fuchsia-900/20 hover:bg-fuchsia-900/30 border-l-2 border-fuchsia-500' };
      case '[SYSTEM]': return { tag: 'text-gray-400 font-bold', text: 'text-gray-300', bg: 'hover:bg-gray-900/30' };
      default: return { tag: 'text-gray-500 font-bold', text: 'text-gray-400', bg: 'hover:bg-gray-900/30' };
    }
  };

  // Generate a consistent color based on string hash for unknown assets
  const getAssetColor = (asset: string) => {
    if (asset === 'CASH') return '#374151';
    
    // Predefined colors for common assets
    const predefined: Record<string, string> = {
      'AAPL': '#3b82f6',
      'NVDA': '#8b5cf6',
      'TSLA': '#10b981',
      'BTC': '#f59e0b',
      'ETH': '#6366f1',
      'SOL': '#14b8a6'
    };
    
    if (predefined[asset]) return predefined[asset];
    
    // Generate color from string hash for unknown assets
    let hash = 0;
    for (let i = 0; i < asset.length; i++) {
      hash = asset.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    // Use a vibrant color palette (HSL)
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 70%, 50%)`;
  };

  const pieData = [
    { name: 'CASH', value: currentData.cash, color: getAssetColor('CASH') },
    ...currentData.positions.map(p => ({
      name: p.asset,
      value: p.value,
      color: getAssetColor(p.asset)
    }))
  ].filter(d => d.value > 0); // Only show non-zero values

  // Dynamic calculation for Advanced Metrics
  const currentMetrics = useMemo(() => {
    const historicalData = data.slice(0, currentIndex + 1);
    if (!historicalData.length) return { winRate: '0.0', trades: 0, maxDrawdown: '0.00', dailyPnl: 0, allTimePnl: 0 };
    
    // 1. Win Rate & Trades
    let totalTrades = 0;
    let winningTrades = 0;
    
    historicalData.forEach((d, i) => {
      if (d.order) {
        totalTrades++;
        let isWin = false;
        
        if (d.order === 'sell') {
          const prev = historicalData[i - 1];
          const pos = prev?.positions.find(p => p.asset === d.asset);
          if (pos && pos.pnl > 0) isWin = true;
        } else if (d.order === 'buy') {
          const currentPos = baseData.positions.find(p => p.asset === d.asset);
          if (currentPos) {
            if (currentPos.pnl > 0) isWin = true;
          } else {
            // Find subsequent sell
            const sellEventIdx = historicalData.findIndex((futureD, idx) => idx > i && futureD.order === 'sell' && futureD.asset === d.asset);
            if (sellEventIdx !== -1) {
              const prevToSell = historicalData[sellEventIdx - 1];
              const pos = prevToSell?.positions.find(p => p.asset === d.asset);
              if (pos && pos.pnl > 0) isWin = true;
            }
          }
        }
        
        if (isWin) winningTrades++;
      }
    });
    
    const winRate = totalTrades > 0 ? ((winningTrades / totalTrades) * 100).toFixed(1) : '0.0';

    // 2. Max Drawdown
    let maxCapital = historicalData[0].capital;
    let maxDrawdown = 0;
    
    historicalData.forEach(d => {
      if (d.capital > maxCapital) {
        maxCapital = d.capital;
      }
      const drawdown = ((d.capital - maxCapital) / maxCapital) * 100;
      if (drawdown < maxDrawdown) {
        maxDrawdown = drawdown;
      }
    });

    // 3. P&L
    const startCapital = historicalData[0].capital;
    const dailyPnl = baseData.capital - startCapital;
    
    // Compte neuf (Jour 1) : All-Time P&L est égal au Today P&L
    const allTimePnl = dailyPnl;

    return {
      winRate,
      trades: totalTrades,
      maxDrawdown: maxDrawdown.toFixed(2),
      dailyPnl,
      allTimePnl
    };
  }, [data, currentIndex, baseData, activeExchange]);

  return (
    <div className="flex flex-col gap-6 pb-10">
      
      {/* Top Section: Agent Status & Metrics (Pleine largeur, aéré) */}
      <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-6 md:p-8 flex flex-col gap-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neon-green to-transparent"></div>
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-3">
            <Activity className="w-6 h-6 md:w-7 md:h-7 text-neon-green" />
            Agent Status
          </h2>
          <div className="flex items-center gap-2 text-neon-green font-mono text-sm bg-[#111] px-4 py-2 rounded-full border border-neon-green/30 self-start sm:self-auto">
            <span className={`w-2.5 h-2.5 rounded-full bg-neon-green ${isAuto ? 'animate-pulse' : 'opacity-50'}`}></span>
            {isAuto ? 'ANALYZING' : 'STANDBY'}
          </div>
        </div>
        
        {/* 3 Metrics Cards - Grille responsive et spacieuse */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#111] p-6 rounded-xl border border-gray-800 flex flex-col justify-center shadow-lg hover:border-gray-700 transition-colors">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-gray-800/50 rounded-lg">
                <Wallet className="w-5 h-5 text-gray-400" />
              </div>
              <span className="text-sm text-gray-400 uppercase font-mono tracking-wider">Cash</span>
            </div>
            <span className="text-3xl md:text-4xl font-bold text-white font-mono tracking-tight break-words">
              {formatCurrency(currentData.cash)}
            </span>
          </div>
          
          <div className="bg-[#111] p-6 rounded-xl border border-gray-800 flex flex-col justify-center shadow-lg hover:border-gray-700 transition-colors">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Briefcase className="w-5 h-5 text-blue-400" />
              </div>
              <span className="text-sm text-gray-400 uppercase font-mono tracking-wider">Holdings</span>
            </div>
            <span className="text-3xl md:text-4xl font-bold text-white font-mono tracking-tight break-words">
              {formatCurrency(currentData.holdingsValue)}
            </span>
          </div>

          <div className="bg-[#111] p-6 rounded-xl border border-gray-800 flex flex-col justify-center shadow-lg hover:border-gray-700 transition-colors relative overflow-hidden">
            <div className={`absolute right-0 top-0 w-1 h-full ${currentData.perf >= 0 ? 'bg-neon-green' : 'bg-neon-red'}`}></div>
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-neon-green/10 rounded-lg">
                <DollarSign className="w-5 h-5 text-neon-green" />
              </div>
              <span className="text-sm text-gray-400 uppercase font-mono tracking-wider">Total Balance</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-4">
              <span className="text-3xl md:text-4xl font-bold text-white font-mono tracking-tight break-words">
                {formatCurrency(currentData.capital)}
              </span>
              <span className={`text-lg font-bold font-mono ${currentData.perf >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
                {currentData.perf >= 0 ? '+' : ''}{currentData.perf.toFixed(2)}%
              </span>
            </div>
          </div>
        </div>

        {/* Advanced Metrics (Quant View) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 mt-2 border-t border-gray-800/50">
          {/* Win Rate */}
          <div className="bg-[#050505] p-4 rounded-xl border border-gray-800/60 flex items-center justify-between group hover:border-gray-700 transition-colors">
            <div>
              <div className="text-xs text-gray-500 uppercase font-mono mb-1">Win Rate</div>
              <div className="text-xl font-bold text-white font-mono">{currentMetrics.winRate}%</div>
              <div className="text-xs text-gray-600 mt-1">sur {currentMetrics.trades} trades</div>
            </div>
            <div className="p-3 bg-blue-500/5 rounded-lg group-hover:bg-blue-500/10 transition-colors">
              <Target className="w-6 h-6 text-blue-500/50" />
            </div>
          </div>

          {/* Max Drawdown */}
          <div className="bg-[#050505] p-4 rounded-xl border border-gray-800/60 flex items-center justify-between group hover:border-gray-700 transition-colors">
            <div>
              <div className="text-xs text-gray-500 uppercase font-mono mb-1">Max Drawdown</div>
              <div className="text-xl font-bold text-orange-500 font-mono">{currentMetrics.maxDrawdown}%</div>
              <div className="text-xs text-gray-600 mt-1">Risque historique</div>
            </div>
            <div className="p-3 bg-orange-500/5 rounded-lg group-hover:bg-orange-500/10 transition-colors">
              <TrendingDown className="w-6 h-6 text-orange-500/50" />
            </div>
          </div>

          {/* P&L */}
          <div className="bg-[#050505] p-4 rounded-xl border border-gray-800/60 flex items-center justify-between group hover:border-gray-700 transition-colors">
            <div className="w-full">
              <div className="text-xs text-gray-500 uppercase font-mono mb-2 flex items-center justify-between">
                <span>Profit & Loss</span>
                <BarChart2 className="w-4 h-4 text-neon-green/50" />
              </div>
              <div className="flex justify-between items-end">
                <div>
                  <div className="text-[10px] text-gray-600 uppercase tracking-wider">Today</div>
                  <div className={`text-sm font-bold font-mono ${currentMetrics.dailyPnl >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
                    {currentMetrics.dailyPnl >= 0 ? '+' : ''}{formatCurrency(currentMetrics.dailyPnl)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-gray-600 uppercase tracking-wider">All-Time</div>
                  <div className={`text-sm font-bold font-mono ${currentMetrics.allTimePnl >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
                    {currentMetrics.allTimePnl >= 0 ? '+' : ''}{formatCurrency(currentMetrics.allTimePnl)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Open Positions Table */}
        <div className="mt-8 pt-6 border-t border-gray-800/50">
          <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
            <Briefcase className="w-5 h-5 text-blue-400" />
            Open Positions
          </h3>
          <div className="overflow-auto max-h-[280px] scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent rounded-lg border border-gray-800/50">
            <table className="w-full text-left border-collapse relative">
              <thead className="sticky top-0 bg-[#0a0a0a] z-10 shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                <tr className="border-b border-gray-800 text-xs uppercase tracking-wider text-gray-500 font-mono">
                  <th className="py-3 pl-4">Asset</th>
                  <th className="py-3">Qty</th>
                  <th className="py-3">Entry Price</th>
                  <th className="py-3">Current Price</th>
                  <th className="py-3">Unrealized P&L</th>
                  <th className="py-3 text-right pr-4">Action</th>
                </tr>
              </thead>
              <tbody className="text-sm font-mono">
                {currentData.positions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500">
                      Aucune position ouverte
                    </td>
                  </tr>
                ) : (
                  currentData.positions.map((pos, idx) => (
                    <tr key={idx} className="border-b border-gray-800/50 hover:bg-[#111] transition-colors group">
                      <td className="py-4 pl-4 font-bold text-white">{pos.asset}</td>
                      <td className="py-4 text-gray-300">{pos.shares.toFixed(4)}</td>
                      <td className="py-4 text-gray-400">{formatCurrency(pos.avgPrice)}</td>
                      <td className="py-4 text-white">{formatCurrency(pos.currentPrice)}</td>
                      <td className={`py-4 font-bold ${pos.pnl >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
                        {pos.pnl >= 0 ? '+' : ''}{formatCurrency(pos.pnl)} ({pos.pnlPercent > 0 ? '+' : ''}{pos.pnlPercent.toFixed(2)}%)
                      </td>
                      <td className="py-4 text-right pr-4">
                        <button
                          onClick={() => handleClosePosition(pos.asset, pos.value)}
                          className="p-2 rounded-lg bg-red-900/20 text-red-500 hover:bg-red-900/40 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Fermer la position"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Section: Charts, Config & Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Pie Chart & Config */}
        <div className="flex flex-col gap-6">
          {/* Pie Chart */}
          <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-6 shadow-xl">
            <h3 className="text-sm text-gray-400 uppercase font-mono mb-6 flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-purple-400" />
              Portfolio Distribution
            </h3>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ backgroundColor: '#0a0a0a', borderColor: '#1f2937', color: '#fff', fontFamily: 'monospace', borderRadius: '0.5rem', padding: '12px' }}
                    itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* Legend */}
            <div className="flex flex-wrap justify-center gap-4 mt-6">
              {pieData.map((entry, index) => (
                <div key={index} className="flex items-center gap-2 bg-[#111] px-3 py-1.5 rounded-lg border border-gray-800">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></div>
                  <span className="text-sm font-mono text-gray-300">{entry.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Configuration Panel */}
          <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Server className="w-5 h-5 text-gray-400" />
                Configuration
              </h2>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="text-xs text-gray-500 uppercase tracking-wider mb-3 block">Active Exchange</label>
                <div className="flex flex-wrap gap-2">
                  <button 
                    type="button"
                    onClick={() => setActiveExchange('ALL')}
                    className={`px-4 py-2 text-sm font-medium rounded-md transition-all border ${activeExchange === 'ALL' ? 'bg-gray-800 text-white border-gray-600 shadow-md' : 'bg-[#111] text-gray-500 border-gray-800 hover:text-gray-300'}`}
                  >
                    All / Vue Unifiée
                  </button>
                  {apiConnections.map(api => (
                    <button 
                      type="button"
                      key={api.name}
                      onClick={() => setActiveExchange(api.name)}
                      className={`px-4 py-2 text-sm font-medium rounded-md transition-all border ${activeExchange === api.name ? 'bg-gray-800 text-white border-gray-600 shadow-md' : 'bg-[#111] text-gray-500 border-gray-800 hover:text-gray-300'}`}
                    >
                      {api.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add API Connection Form */}
              <div className="pt-4 border-t border-gray-800">
                {!isAddingApi ? (
                  <button 
                    type="button"
                    onClick={() => setIsAddingApi(true)}
                    className="w-full py-3 rounded-xl border border-dashed border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 transition-colors flex items-center justify-center gap-2 text-sm font-medium"
                  >
                    <Plus className="w-4 h-4" />
                    Ajouter une connexion API
                  </button>
                ) : (
                  <form onSubmit={handleAddApi} className="bg-[#111] p-4 rounded-xl border border-gray-800 space-y-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-bold text-white">Nouvelle Connexion</h3>
                      <button type="button" onClick={() => setIsAddingApi(false)} className="text-gray-500 hover:text-white">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 uppercase font-mono mb-1 block">Nom de l'Exchange</label>
                      <input 
                        type="text" 
                        required
                        value={newApiName}
                        onChange={(e) => setNewApiName(e.target.value)}
                        placeholder="ex: Kraken" 
                        className="w-full bg-[#0a0a0a] border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-green/50 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 uppercase font-mono mb-1 block">API Key</label>
                      <input 
                        type="password" 
                        required
                        value={newApiKey}
                        onChange={(e) => setNewApiKey(e.target.value)}
                        placeholder="••••••••••••••••" 
                        className="w-full bg-[#0a0a0a] border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-green/50 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-500 uppercase font-mono mb-1 block">Secret Key</label>
                      <input 
                        type="password" 
                        required
                        value={newApiSecret}
                        onChange={(e) => setNewApiSecret(e.target.value)}
                        placeholder="••••••••••••••••" 
                        className="w-full bg-[#0a0a0a] border border-gray-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-neon-green/50 font-mono"
                      />
                    </div>
                    <button type="submit" className="w-full py-2 bg-neon-green/10 text-neon-green border border-neon-green/30 rounded hover:bg-neon-green/20 transition-colors text-sm font-bold">
                      Enregistrer
                    </button>
                  </form>
                )}
              </div>

              <div className="pt-6 border-t border-gray-800">
                <label className="text-xs text-gray-500 uppercase tracking-wider mb-3 block">Stratégie de l'Agent</label>
                <select
                  value={strategy}
                  onChange={handleStrategyChange}
                  className="w-full bg-[#111] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-neon-green/50 font-mono transition-colors appearance-none cursor-pointer"
                  style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 1rem center', backgroundSize: '1.2em' }}
                >
                  <option value="Prudente (Low Risk)">Prudente (Low Risk)</option>
                  <option value="Équilibrée (Standard)">Équilibrée (Standard)</option>
                  <option value="Agressive (High Volatility)">Agressive (High Volatility)</option>
                </select>
              </div>

              <div className="pt-6 border-t border-gray-800">
                <label className="text-xs text-gray-500 uppercase tracking-wider mb-3 block">Trading Mode</label>
                <div className="flex flex-col gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsAuto(!isAuto)}
                    className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-3 transition-all text-sm tracking-wide ${
                      isAuto 
                        ? 'bg-neon-red/10 text-neon-red border border-neon-red/50 hover:bg-neon-red/20 shadow-[0_0_15px_rgba(255,0,60,0.15)]' 
                        : 'bg-neon-green/10 text-neon-green border border-neon-green/50 hover:bg-neon-green/20 shadow-[0_0_15px_rgba(0,255,0,0.15)]'
                    }`}
                  >
                    {isAuto ? <Square className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
                    {isAuto ? 'STOP AUTO-TRADING' : 'START AUTO-TRADING'}
                  </button>

                  <button 
                    type="button"
                    onClick={() => setIsLiquidating(true)}
                    disabled={isLiquidated}
                    className="w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all text-sm tracking-wide bg-red-900/20 text-red-500 border border-red-900/50 hover:bg-red-900/40 hover:border-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    LIQUIDATE ALL
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button type="button" className="w-full py-3 rounded-xl bg-[#111] border border-gray-800 text-gray-400 hover:text-white hover:bg-gray-800 transition-colors flex items-center justify-center gap-2 text-sm font-medium">
                  <RefreshCw className="w-4 h-4" />
                  Force Price Refresh
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Terminal & Chat */}
        <div className="lg:col-span-2 relative h-[600px] lg:h-auto">
          <div className="absolute inset-0 bg-[#050505] border border-gray-800 rounded-xl flex flex-col overflow-hidden shadow-2xl">
            <div className="bg-[#0a0a0a] border-b border-gray-800 p-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <TerminalSquare className="w-5 h-5 text-gray-400" />
                <span className="text-sm font-mono text-gray-400">grok_agent_console.sh</span>
              </div>
              <div className="flex gap-2">
                <div className="w-3.5 h-3.5 rounded-full bg-gray-700"></div>
                <div className="w-3.5 h-3.5 rounded-full bg-gray-700"></div>
                <div className="w-3.5 h-3.5 rounded-full bg-gray-700"></div>
              </div>
            </div>
            
            {/* Logs Area */}
            <div 
              ref={logsContainerRef}
              className="flex-1 min-h-0 p-6 overflow-y-auto font-mono text-sm space-y-2 bg-[#050505] scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent"
            >
              {allLogs.map((log, i) => {
                const style = getLogStyle(log);
                return (
                  <div key={i} className={`flex flex-col sm:flex-row gap-2 sm:gap-4 leading-relaxed p-2 rounded transition-colors ${style.bg || 'hover:bg-gray-900/30'}`}>
                    <span className="text-gray-600 shrink-0">[{log.time}]</span>
                    <span className={`${style.tag} shrink-0 sm:w-[140px]`}>{log.tag}</span>
                    <span className={`${style.text} break-words`}>
                      {log.tag === '[ERROR]' && <AlertTriangle className="w-4 h-4 inline mr-1.5 -mt-0.5" />}
                      {log.msg}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Chat Input Area */}
            <form onSubmit={handleSendMessage} className="bg-[#0a0a0a] border-t border-gray-800 p-4 flex gap-3 shrink-0">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Envoyer une directive à Grok (ex: 'Ferme toutes les positions TSLA')..."
                className="flex-1 bg-[#111] border border-gray-800 rounded-xl px-5 py-3 text-sm text-white focus:outline-none focus:border-neon-green/50 font-mono transition-colors shadow-inner"
              />
              <button
                type="submit"
                disabled={!chatInput.trim()}
                className="bg-neon-green/10 text-neon-green border border-neon-green/30 px-6 py-3 rounded-xl hover:bg-neon-green/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center shadow-lg"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Liquidation Modal */}
      {isLiquidating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#0a0a0a] border border-red-900/50 rounded-2xl max-w-md w-full p-6 shadow-[0_0_50px_rgba(255,0,0,0.15)]">
            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-900/20 text-red-500 mx-auto mb-6">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-white text-center mb-4">
              ⚠️ ATTENTION
            </h3>
            <p className="text-gray-300 text-center mb-8 leading-relaxed">
              Voulez-vous vraiment clôturer TOUTES les positions ouvertes au prix du marché et repasser 100% en Cash ?
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setIsLiquidating(false)}
                className="flex-1 py-3 rounded-xl font-bold text-sm bg-[#111] border border-gray-800 text-gray-300 hover:bg-gray-800 hover:text-white transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleConfirmLiquidation}
                className="flex-1 py-3 rounded-xl font-bold text-sm bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-900/20"
              >
                Confirmer la Liquidation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
