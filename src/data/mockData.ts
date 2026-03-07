/**
 * ============================================================================
 * ⚠️ ARCHITECTURE NOTE: TICKER AGNOSTIC DESIGN
 * ============================================================================
 * The assets (AAPL, BTC, etc.) used in this file are strictly VISUAL PLACEHOLDERS
 * for the frontend preview. 
 * 
 * The UI components (AdminPanel, VisualizationPanel, charts, tables) are designed 
 * to be 100% "Ticker Agnostic". They dynamically render any asset symbol (string) 
 * provided by the backend.
 * 
 * When the real AI brain (Grok) is connected, it can trade ANY asset (e.g., MSFT, 
 * DOGE, ORANGE, etc.) on ANY exchange. The frontend will automatically adapt, 
 * generate colors, and display the new assets without requiring any code changes.
 * ============================================================================
 */

export type Position = {
  asset: string;
  shares: number;
  avgPrice: number;
  currentPrice: number;
  value: number;
  pnl: number;
  pnlPercent: number;
  exchange: string; // Ticker Agnostic: Can be 'IBKR', 'Binance', 'Coinbase', 'Kraken', etc.
};

export type LogEntry = {
  time: string;
  tag: string;
  msg: string;
};

export type DataPoint = {
  index: number;
  timestamp: string;
  time: string;
  perf: number; // PnL_Percent
  capital: number; // TotalBalance
  cash: number;
  holdingsValue: number;
  pnlValue: number; // PnL_Value
  positions: Position[];
  order: 'buy' | 'sell' | null;
  actionText: string | null;
  reason: string | null;
  detailedReasoning: string | null;
  asset: string | null;
  stepLogs: LogEntry[];
  marketData: Record<string, { open: number, high: number, low: number, close: number }>;
};

const INITIAL_CAPITAL = 150000;

export const generateChartData = (): DataPoint[] => {
  const data: DataPoint[] = [];
  let currentTime = new Date(2026, 2, 6, 9, 30, 0);
  let currentCash = INITIAL_CAPITAL;
  let currentPositions: { asset: string, shares: number, avgPrice: number }[] = [];

  const assetPrices: Record<string, number> = {
    'AAPL': 150,
    'BTC': 60000,
    'NVDA': 800,
  };

  const assetOhlc: Record<string, { open: number, high: number, low: number, close: number }> = {
    'AAPL': { open: 150, high: 150, low: 150, close: 150 },
    'BTC': { open: 60000, high: 60000, low: 60000, close: 60000 },
    'NVDA': { open: 800, high: 800, low: 800, close: 800 },
  };

  for (let i = 0; i < 100; i++) {
    const stepLogs: LogEntry[] = [];
    const hours = String(currentTime.getHours()).padStart(2, '0');
    const minutes = String(currentTime.getMinutes()).padStart(2, '0');
    const timeStr = `${hours}:${minutes}`;
    
    // Helper to get a timestamp with seconds for logs
    const getLogTime = (offsetSec: number = 0) => {
      const logDate = new Date(currentTime.getTime() + offsetSec * 1000);
      const h = String(logDate.getHours()).padStart(2, '0');
      const m = String(logDate.getMinutes()).padStart(2, '0');
      const s = String(logDate.getSeconds()).padStart(2, '0');
      return `${h}:${m}:${s}`;
    };

    const addLog = (tag: string, msg: string, offsetSec: number = 0) => {
      stepLogs.push({ time: getLogTime(offsetSec), tag, msg });
    };

    if (i === 0) {
      addLog('[MARKET_INFO]', `Market Open. System initialized. Baseline set to $${INITIAL_CAPITAL}.`, 0);
    }

    // Update prices (only after i=0 so we start at base prices)
    if (i > 0) {
      for (const asset of Object.keys(assetPrices)) {
        const seed = asset.charCodeAt(0) + i * 42;
        const r = Math.sin(seed) * 10000;
        const random = r - Math.floor(r);
        // Add a slight upward trend to BTC, NVDA, AAPL to make PnL positive eventually
        const trend = 0.0005; 
        const change = (random - 0.5) * 0.008 + trend; 
        const oldPrice = assetPrices[asset];
        const newPrice = oldPrice * (1 + change);
        
        // Generate OHLC
        const volatility = Math.abs(newPrice - oldPrice) * 1.5;
        const high = Math.max(oldPrice, newPrice) + volatility * Math.random();
        const low = Math.min(oldPrice, newPrice) - volatility * Math.random();
        
        assetOhlc[asset] = {
          open: oldPrice,
          high: high,
          low: low,
          close: newPrice
        };
        
        assetPrices[asset] = newPrice;
      }
    }

    let order: 'buy' | 'sell' | null = null;
    let actionText: string | null = null;
    let reason: string | null = null;
    let detailedReasoning: string | null = null;
    let orderAsset: string | null = null;

    // Execute orders
    if (i === 5) { // 09:35
      const asset = 'AAPL';
      const shares = 50;
      const price = assetPrices[asset];
      const cost = shares * price;
      
      currentCash -= cost;
      currentPositions.push({ asset, shares, avgPrice: price });
      
      orderAsset = asset; order = 'buy'; actionText = `Achat ${shares} ${asset}`; reason = 'Cassure de résistance';
      detailedReasoning = "Volume anormal détecté à l'ouverture. Cassure de la résistance des 150$. Achat de momentum.";
      addLog('[THOUGHT]', `Volume d'achat en hausse détecté sur ${asset}, configuration technique favorable. Déclenchement de l'ordre d'achat.`, 13);
      addLog('[ORDER]', `EXECUTED: BUY ${shares} ${asset} @ $${price.toFixed(2)}`, 14);
    }
    
    if (i === 25) { // 09:55
      const asset = 'BTC';
      const shares = 0.5;
      const price = assetPrices[asset];
      const cost = shares * price;
      
      currentCash -= cost;
      currentPositions.push({ asset, shares, avgPrice: price });
      
      orderAsset = asset; order = 'buy'; actionText = `Achat ${shares} ${asset}`; reason = 'Accumulation institutionnelle';
      detailedReasoning = "Forte entrée de capitaux détectée sur les ETFs Spot. Achat stratégique sur le support majeur.";
      addLog('[THOUGHT]', `Forte entrée de capitaux détectée sur ${asset}. Support majeur atteint. Préparation de l'ordre d'achat.`, 21);
      addLog('[ORDER]', `EXECUTED: BUY ${shares} ${asset} @ $${price.toFixed(2)}`, 22);
    }

    if (i === 55) { // 10:25
      const asset = 'NVDA';
      const shares = 20;
      const price = assetPrices[asset];
      const cost = shares * price;
      
      currentCash -= cost;
      currentPositions.push({ asset, shares, avgPrice: price });
      
      orderAsset = asset; order = 'buy'; actionText = `Achat ${shares} ${asset}`; reason = 'Achat au plus bas (Dip)';
      detailedReasoning = "Le RSI est tombé à 15 (survente historique). Divergence haussière détectée sur le MACD en M15. Tentative d'achat 'Buy the Dip' avec un stop très serré.";
      addLog('[THOUGHT]', `RSI en survente historique (15) sur ${asset}. Divergence haussière MACD confirmée. Tentative d'achat 'Buy the Dip'.`, 9);
      addLog('[ORDER]', `EXECUTED: BUY ${shares} ${asset} @ $${price.toFixed(2)}`, 10);
    }

    if (i === 85) { // 10:55
      const asset = 'BTC';
      const posIndex = currentPositions.findIndex(p => p.asset === asset);
      if (posIndex !== -1) {
        const pos = currentPositions[posIndex];
        const price = assetPrices[asset];
        const revenue = pos.shares * price;
        
        currentCash += revenue;
        currentPositions.splice(posIndex, 1); // Remove position
        
        orderAsset = asset; order = 'sell'; actionText = `Vente ${pos.shares} ${asset}`; reason = 'Prise de profit';
        detailedReasoning = "Résistance majeure atteinte. Prise de profit totale avant annonce macroéconomique.";
        addLog('[THOUGHT]', `Objectif de profit atteint ou signal de retournement baissier sur ${asset}. Sécurisation des gains.`, 44);
        addLog('[ORDER]', `EXECUTED: SELL ${pos.shares} ${asset} @ $${price.toFixed(2)}`, 45);
      }
    }

    // Calculate Holdings Value
    let currentHoldingsValue = 0;
    const detailedPositions: Position[] = currentPositions.map(p => {
      const currentPrice = assetPrices[p.asset];
      const value = p.shares * currentPrice;
      const pnl = value - (p.shares * p.avgPrice);
      const pnlPercent = (pnl / (p.shares * p.avgPrice)) * 100;
      const exchange = ['AAPL', 'NVDA', 'TSLA'].includes(p.asset) ? 'IBKR' : 'Binance';
      
      currentHoldingsValue += value;
      
      return {
        asset: p.asset,
        shares: p.shares,
        avgPrice: p.avgPrice,
        currentPrice,
        value,
        pnl,
        pnlPercent,
        exchange
      };
    });

    const currentTotalBalance = currentCash + currentHoldingsValue;
    const pnlValue = currentTotalBalance - INITIAL_CAPITAL;
    const pnlPercent = (pnlValue / INITIAL_CAPITAL) * 100;

    // Generate random background logs
    const seed = i * 25;
    const rLog = Math.sin(seed) * 10000 - Math.floor(Math.sin(seed) * 10000);
    if (rLog > 0.95) {
      addLog('[ERROR]', `API Rate limit exceeded. Retrying in 500ms...`, Math.floor(rLog * 60));
    } else if (rLog > 0.80) {
      addLog('[REFLECTION]', `Autocritique: Les 5 derniers trades ont un winrate de 40%. Le modèle de volatilité sous-estime le bruit de marché. Ajustement du paramètre alpha à 0.015.`, Math.floor(rLog * 60));
    } else if (rLog > 0.60) {
      addLog('[THOUGHT]', `Le RSI approche de la zone de survente (32). J'attends une confirmation du MACD avant de déclencher un achat.`, Math.floor(rLog * 60));
    }

    const year = currentTime.getFullYear();
    const month = String(currentTime.getMonth() + 1).padStart(2, '0');
    const day = String(currentTime.getDate()).padStart(2, '0');
    const timestampStr = `${year}-${month}-${day}T${timeStr}:00Z`;

    stepLogs.sort((a, b) => a.time.localeCompare(b.time));

    data.push({
      index: i,
      timestamp: timestampStr,
      time: timeStr,
      perf: Number(pnlPercent.toFixed(4)),
      capital: Number(currentTotalBalance.toFixed(2)),
      cash: Number(currentCash.toFixed(2)),
      holdingsValue: Number(currentHoldingsValue.toFixed(2)),
      pnlValue: Number(pnlValue.toFixed(2)),
      positions: detailedPositions,
      order,
      actionText,
      reason,
      detailedReasoning,
      asset: orderAsset,
      stepLogs,
      marketData: JSON.parse(JSON.stringify(assetOhlc))
    });

    currentTime.setMinutes(currentTime.getMinutes() + 1);
  }
  return data;
};

export const FULL_DATA = generateChartData();
export const IBKR_DATA = FULL_DATA;
export const BINANCE_DATA = FULL_DATA;
export const COMBINED_DATA = FULL_DATA;
