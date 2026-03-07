import React, { useState, useEffect } from 'react';
import { Activity, TerminalSquare } from 'lucide-react';
import AdminPanel from './components/AdminPanel';
import VisualizationPanel from './components/VisualizationPanel';
import { Toaster } from 'react-hot-toast';
import { useAgentData } from './hooks/useAgentData';

export default function App() {
  const [activeTab, setActiveTab] = useState<'admin' | 'viz'>('admin');
  
  // The hook handles global state and data fetching
  const { 
    currentIndex, 
    setCurrentIndex,
    isPlaying,
    setIsPlaying,
    speed,
    setSpeed,
    activeExchange,
    setActiveExchange,
    currentData
  } = useAgentData();

  return (
    <div className="min-h-screen bg-[#050505] text-gray-300 flex flex-col font-sans selection:bg-neon-green selection:text-black">
      <Toaster 
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#111',
            color: '#fff',
            border: '1px solid #333',
            fontFamily: 'monospace',
            fontSize: '14px',
          },
          success: {
            iconTheme: {
              primary: '#00ff00',
              secondary: '#111',
            },
          },
          error: {
            iconTheme: {
              primary: '#ff0000',
              secondary: '#111',
            },
          },
        }}
      />
      {/* Header */}
      <header className="border-b border-gray-800 bg-[#0a0a0a] p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-neon-green/20 border border-neon-green flex items-center justify-center">
            <Activity className="text-neon-green w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold tracking-wider text-white">
            GROK<span className="text-neon-green">.TRADER</span>
          </h1>
        </div>
        
        {/* Tabs */}
        <div className="flex bg-[#111] p-1 rounded-lg border border-gray-800">
          <button
            onClick={() => setActiveTab('admin')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
              activeTab === 'admin' 
                ? 'bg-gray-800 text-neon-green shadow-[0_0_10px_rgba(0,255,0,0.1)]' 
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <TerminalSquare className="w-4 h-4" />
            Admin Panel
          </button>
          <button
            onClick={() => setActiveTab('viz')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
              activeTab === 'viz' 
                ? 'bg-gray-800 text-neon-green shadow-[0_0_10px_rgba(0,255,0,0.1)]' 
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Activity className="w-4 h-4" />
            Visualization
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto flex flex-col p-4 md:p-6 lg:p-8">
        {activeTab === 'admin' ? (
          <AdminPanel />
        ) : (
          <VisualizationPanel />
        )}
      </main>
    </div>
  );
}
