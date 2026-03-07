import { create } from 'zustand';
import { IBKR_DATA, BINANCE_DATA, COMBINED_DATA, DataPoint, LogEntry } from '../data/mockData';
import toast from 'react-hot-toast';

interface AgentState {
  // Global Data
  activeExchange: 'ALL' | 'IBKR' | 'Binance' | string;
  currentIndex: number;
  isPlaying: boolean;
  speed: number;
  
  // Agent Configuration
  strategy: string;
  isTrading: boolean;
  
  // User Logs (Console)
  userLogs: LogEntry[];
  
  // Actions
  setActiveExchange: (exchange: string) => void;
  setCurrentIndex: (index: number | ((prev: number) => number)) => void;
  setIsPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  setStrategy: (strategy: string) => void;
  setIsTrading: (trading: boolean) => void;
  addUserLog: (log: LogEntry) => void;
  
  // Derived Data Getters
  getCurrentData: () => DataPoint[];
  getCurrentDataPoint: () => DataPoint;
}

export const useAgentStore = create<AgentState>((set, get) => ({
  activeExchange: 'ALL',
  currentIndex: 0,
  isPlaying: false,
  speed: 1,
  
  strategy: 'Équilibrée (Standard)',
  isTrading: false,
  
  userLogs: [],
  
  setActiveExchange: (exchange) => {
    set({ activeExchange: exchange });
    const data = get().getCurrentData();
    if (get().currentIndex >= data.length) {
      set({ currentIndex: data.length - 1 });
    }
  },
  
  setCurrentIndex: (indexOrUpdater) => {
    set((state) => {
      const newIndex = typeof indexOrUpdater === 'function' ? indexOrUpdater(state.currentIndex) : indexOrUpdater;
      return { currentIndex: newIndex };
    });
  },
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setSpeed: (speed) => set({ speed }),
  setStrategy: (strategy) => set({ strategy }),
  setIsTrading: (trading) => set({ isTrading: trading }),
  addUserLog: (log) => set((state) => ({ userLogs: [...state.userLogs, log] })),
  
  getCurrentData: () => {
    const { activeExchange } = get();
    return activeExchange === 'IBKR' ? IBKR_DATA : 
           activeExchange === 'Binance' ? BINANCE_DATA : 
           COMBINED_DATA;
  },
  
  getCurrentDataPoint: () => {
    const data = get().getCurrentData();
    const index = get().currentIndex;
    return data[index] || data[0];
  }
}));

// Setup global subscription for toast notifications
// This runs once and prevents duplicate toasts when the hook is used in multiple components
let prevIndex = -1;
useAgentStore.subscribe((state) => {
  if (state.isPlaying && state.currentIndex === prevIndex + 1) {
    const currentDataPoint = state.getCurrentDataPoint();
    const logs = currentDataPoint.stepLogs || [];
    
    logs.forEach(log => {
      if (log.tag === '[ORDER]') {
        toast.success(log.msg, {
          id: `order-${state.currentIndex}-${log.time}`, // Prevent duplicates
          duration: 4000,
          icon: '🟢',
        });
      } else if (log.tag === '[ERROR]') {
        toast.error(log.msg, {
          id: `error-${state.currentIndex}-${log.time}`,
          duration: 5000,
          icon: '⚠️',
        });
      }
    });
  }
  prevIndex = state.currentIndex;
});

// Custom Hook that acts as the single entry point for data
// In the future, this is where we'll add `useEffect` to fetch from Python API / WebSockets
export const useAgentData = () => {
  const store = useAgentStore();
  const currentData = store.getCurrentData();
  const currentDataPoint = store.getCurrentDataPoint();

  return {
    ...store,
    currentData,
    currentDataPoint,
  };
};
