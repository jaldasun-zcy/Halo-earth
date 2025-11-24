import React, { useState, useCallback, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Globe, Cpu, Loader2, Hand, Info } from 'lucide-react';
import EarthScene from './components/EarthScene';
import HandTracker from './components/HandTracker';
import { InteractionMode, EducationalContent } from './types';
import { fetchEarthFact } from './services/geminiService';

const App: React.FC = () => {
  // State for Earth Transformation
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(2);
  const [interactionMode, setInteractionMode] = useState<InteractionMode>(InteractionMode.IDLE);
  
  // State for Content
  const [activeContent, setActiveContent] = useState<EducationalContent | null>(null);
  const [isLoadingContent, setIsLoadingContent] = useState(false);

  // Initialize with a fact
  useEffect(() => {
    handleTopicSelect('Planet Earth');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleHandUpdate = useCallback((dX: number, dY: number, dZoom: number, mode: InteractionMode) => {
    setInteractionMode(mode);
    
    if (mode === InteractionMode.ROTATING) {
      setRotation(prev => ({
        x: prev.x + dX,
        y: prev.y + dY
      }));
    } else if (mode === InteractionMode.ZOOMING) {
      setZoom(prev => {
        const newZoom = prev + dZoom;
        return Math.max(1.2, Math.min(3.5, newZoom));
      });
    }
  }, []);

  const handleTopicSelect = async (topic: string) => {
    setIsLoadingContent(true);
    const data = await fetchEarthFact(topic);
    setActiveContent(data);
    setIsLoadingContent(false);
  };

  const topics = [
    'Tectonic Plates', 
    'Atmosphere Layers', 
    'Ocean Currents', 
    'Polar Ice Caps', 
    'Amazon Rainforest'
  ];

  return (
    <div className="relative w-full h-screen bg-black text-white overflow-hidden font-sans selection:bg-cyan-500/30">
      
      {/* 3D Scene Layer */}
      <div className="absolute inset-0 z-0">
        <Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
          <EarthScene rotation={rotation} zoom={zoom} />
        </Canvas>
      </div>

      {/* Holographic UI Layer */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-6">
        
        {/* Header */}
        <header className="flex justify-between items-start pointer-events-auto">
          <div className="flex flex-col gap-1">
            <h1 className="text-4xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-blue-600 drop-shadow-[0_0_10px_rgba(0,255,255,0.5)]">
              HOLO<span className="text-white">EARTH</span>
            </h1>
            <div className="flex items-center gap-2 text-xs text-cyan-400 font-mono">
              <Cpu size={14} />
              <span>SYSTEM: ONLINE</span>
              <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse ml-2"></span>
            </div>
          </div>
          
          <div className="bg-black/40 backdrop-blur-md border border-cyan-500/20 p-4 rounded-xl shadow-[0_0_20px_rgba(0,255,255,0.1)]">
             <HandTracker onUpdate={handleHandUpdate} />
             <div className="mt-2 text-[10px] text-cyan-300/70 text-center font-mono">
                {interactionMode === InteractionMode.IDLE && "STATUS: SCANNING..."}
                {interactionMode === InteractionMode.ROTATING && "STATUS: ROTATION LINKED"}
                {interactionMode === InteractionMode.ZOOMING && "STATUS: MAGNIFICATION"}
             </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex flex-1 items-center justify-between mt-8 pointer-events-none">
          
          {/* Left Panel: Topics */}
          <div className="pointer-events-auto w-64 space-y-4">
            <div className="text-xs font-mono text-cyan-500 mb-2 tracking-widest border-b border-cyan-900 pb-1">
              DATA MODULES
            </div>
            {topics.map((topic) => (
              <button
                key={topic}
                onClick={() => handleTopicSelect(topic)}
                className="group w-full text-left relative overflow-hidden rounded-r-lg p-3 transition-all hover:pl-6 bg-gradient-to-r from-cyan-900/20 to-transparent border-l-2 border-cyan-800 hover:border-cyan-400 hover:from-cyan-900/40"
              >
                <div className="absolute inset-0 bg-cyan-400/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <span className="text-cyan-100 font-mono text-sm relative z-10 group-hover:text-white transition-colors">
                  {topic.toUpperCase()}
                </span>
              </button>
            ))}
          </div>

          {/* Right Panel: Information */}
          <div className="pointer-events-auto w-80 lg:w-96">
            <div className="relative bg-black/60 backdrop-blur-lg border-t border-b border-cyan-500/30 p-6 rounded-xl shadow-[0_0_30px_rgba(0,0,0,0.5)]">
              {/* Decorative corners */}
              <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-cyan-500"></div>
              <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-cyan-500"></div>
              <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-cyan-500"></div>
              <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-cyan-500"></div>

              {isLoadingContent ? (
                 <div className="flex flex-col items-center justify-center py-8 text-cyan-400">
                    <Loader2 className="animate-spin mb-2" size={24} />
                    <span className="text-xs font-mono animate-pulse">DECRYPTING ARCHIVES...</span>
                 </div>
              ) : activeContent ? (
                <>
                  <div className="flex items-center gap-2 mb-3 text-cyan-400">
                    <Info size={16} />
                    <span className="text-xs font-mono tracking-widest uppercase">{activeContent.category}</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-4 leading-none">{activeContent.title}</h2>
                  <p className="text-gray-300 text-sm leading-relaxed font-light border-l-2 border-cyan-900 pl-4">
                    {activeContent.content}
                  </p>
                </>
              ) : (
                <div className="text-center text-gray-500 py-4 text-sm font-mono">
                  SELECT A MODULE TO BEGIN
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Footer Instructions */}
        <footer className="mt-8 flex justify-center pb-4 pointer-events-auto">
          <div className="flex items-center gap-8 bg-black/40 px-6 py-2 rounded-full border border-white/10 backdrop-blur-sm">
             <div className="flex items-center gap-2">
                <Hand size={16} className="text-cyan-400" />
                <span className="text-[10px] text-gray-400 font-mono">PINCH ONE HAND TO ROTATE</span>
             </div>
             <div className="w-px h-4 bg-white/20"></div>
             <div className="flex items-center gap-2">
                <div className="flex">
                  <Hand size={16} className="text-cyan-400 -mr-2" />
                  <Hand size={16} className="text-cyan-400" />
                </div>
                <span className="text-[10px] text-gray-400 font-mono">USE TWO HANDS TO ZOOM</span>
             </div>
          </div>
        </footer>
      </div>

    </div>
  );
};

export default App;