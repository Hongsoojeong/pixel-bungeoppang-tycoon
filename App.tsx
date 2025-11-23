import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GamePhase, Tool, MoldState, MoldData, Customer, GameStats } from './types';
import { GAME_CONSTANTS, CUSTOMER_NAMES } from './constants';
import { generateDailyReport } from './services/geminiService';
import { IconKettle, IconSpoon, IconPick, IconBag, IconHandle, FishShape, ClosedMoldShape } from './components/Icons';

// --- Sub-components ---

const ToolButton = ({ 
  tool, 
  active, 
  onClick, 
  icon, 
  label, 
  shortcut 
}: { 
  tool: Tool; 
  active: boolean; 
  onClick: (t: Tool) => void; 
  icon: React.ReactNode; 
  label: string; 
  shortcut: string 
}) => (
  <button
    onClick={() => onClick(tool)}
    className={`
      relative flex flex-col items-center justify-center p-2 rounded-lg border-b-4 transition-all
      w-16 h-20 md:w-20 md:h-24
      ${active 
        ? 'bg-yellow-200 border-yellow-600 translate-y-1' 
        : 'bg-white border-gray-400 hover:bg-gray-50'
      }
    `}
  >
    <div className={`text-2xl md:text-3xl mb-1 md:mb-2 ${active ? 'animate-bounce-pixel' : ''}`}>
      {icon}
    </div>
    <span className="text-[8px] md:text-[10px] font-pixel text-center leading-tight">{label}</span>
    <div className="absolute top-1 right-1 text-[8px] bg-gray-800 text-white px-1 rounded hidden md:block">
      {shortcut}
    </div>
  </button>
);

const CustomerComponent = ({ customer, onClick }: { customer: Customer; onClick: () => void }) => {
  const faceColor = ['bg-blue-300', 'bg-red-300', 'bg-green-300', 'bg-yellow-300'][parseInt(customer.id) % 4];

  return (
    <div 
      className="absolute bottom-24 transition-all duration-500 flex flex-col items-center cursor-pointer hover:scale-105 z-20"
      style={{ left: '50%', transform: 'translateX(-50%)' }}
      onClick={onClick}
    >
      <div className="mb-2 bg-white border-2 border-black p-3 rounded-xl relative animate-bounce-pixel min-w-[120px]">
        <p className="font-pixel text-xs text-center">
          {customer.orderCount} Fish Please!
        </p>
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-black"></div>
      </div>

      <div className={`w-24 h-32 ${faceColor} border-4 border-black relative`}>
        <div className="absolute top-8 left-4 w-2 h-2 bg-black"></div>
        <div className="absolute top-8 right-4 w-2 h-2 bg-black"></div>
        <div className="absolute bottom-8 left-8 w-8 h-2 bg-black"></div>
        
        <div className="absolute -right-4 top-0 h-full w-2 bg-gray-300 border border-black">
          <div 
            className={`w-full transition-all duration-200 ${customer.patience < 30 ? 'bg-red-500' : 'bg-green-500'}`}
            style={{ height: `${(customer.patience / customer.maxPatience) * 100}%`, marginTop: 'auto' }}
          ></div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  // --- Game State ---
  const [phase, setPhase] = useState<GamePhase>(GamePhase.START);
  const [selectedTool, setSelectedTool] = useState<Tool>(Tool.KETTLE);
  
  // Cooking State
  const [molds, setMolds] = useState<MoldData[]>(
    Array(6).fill(null).map((_, i) => ({ id: i, state: MoldState.EMPTY, cookProgress: 0, quality: 'RAW' }))
  );
  
  // Tray State (Inventory)
  const [trayCount, setTrayCount] = useState<number>(0);
  const [bagCount, setBagCount] = useState<number>(0); // Items currently held in hand/bag

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [stats, setStats] = useState<GameStats>({
    money: 0,
    reputation: 100,
    servedCustomers: 0,
    burntFish: 0,
    perfectFish: 0,
    day: 1
  });
  const [gameTime, setGameTime] = useState(GAME_CONSTANTS.TOTAL_GAME_TIME);
  const [aiReport, setAiReport] = useState<string>("");
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<{msg: string, color: string} | null>(null);

  const requestRef = useRef<number>();
  const lastTimeRef = useRef<number>();

  // --- Game Loop ---
  const updateGame = useCallback((time: number) => {
    if (phase !== GamePhase.PLAYING) return;
    
    // Manage Molds (Cooking Logic)
    setMolds(prevMolds => prevMolds.map(mold => {
      if (mold.state !== MoldState.CLOSED) return mold;

      let newProgress = mold.cookProgress + GAME_CONSTANTS.COOK_SPEED;
      let newQuality = mold.quality;

      // Cooking threshold logic
      if (newProgress > 100 && newProgress < GAME_CONSTANTS.BURN_THRESHOLD) {
        newQuality = 'PERFECT';
      } else if (newProgress >= GAME_CONSTANTS.BURN_THRESHOLD) {
        newQuality = 'BURNT';
      }

      return { ...mold, cookProgress: newProgress, quality: newQuality };
    }));

    // Manage Customer
    setCustomer(prevCustomer => {
      if (!prevCustomer) {
        if (Math.random() < 0.01) {
           return {
             id: Date.now().toString(),
             orderCount: Math.floor(Math.random() * 3) + 1,
             patience: 100,
             maxPatience: 100,
             state: 'WAITING',
             dialogue: '...'
           };
        }
        return null;
      } else {
        const newPatience = prevCustomer.patience - GAME_CONSTANTS.PATIENCE_DECAY;
        if (newPatience <= 0) {
          showFeedback("Angry Exit!", "text-red-600");
          setStats(s => ({ ...s, reputation: Math.max(0, s.reputation - 10) }));
          return null; 
        }
        return { ...prevCustomer, patience: newPatience };
      }
    });

  }, [phase]);

  const tick = useCallback((time: number) => {
    if (lastTimeRef.current !== undefined) {
      updateGame(time);
    }
    lastTimeRef.current = time;
    requestRef.current = requestAnimationFrame(tick);
  }, [updateGame]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [tick]);

  useEffect(() => {
    if (phase !== GamePhase.PLAYING) return;
    const timer = setInterval(() => {
      setGameTime(prev => {
        if (prev <= 0) {
          endDay();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const endDay = async () => {
    setPhase(GamePhase.REPORT);
    setIsLoadingReport(true);
    const report = await generateDailyReport(stats);
    setAiReport(report);
    setIsLoadingReport(false);
  };

  const showFeedback = (msg: string, color: string) => {
    setFeedbackMessage({ msg, color });
    setTimeout(() => setFeedbackMessage(null), 1000);
  };

  // --- Interactions ---
  
  const handleMoldClick = (index: number) => {
    if (phase !== GamePhase.PLAYING) return;
    
    setMolds(currentMolds => {
      const newMolds = [...currentMolds];
      const mold = newMolds[index];
      const newState = { ...mold };

      switch (selectedTool) {
        case Tool.KETTLE:
          if (mold.state === MoldState.EMPTY) {
            newState.state = MoldState.BATTER_BOTTOM;
          } else if (mold.state === MoldState.HAS_BEAN) {
            newState.state = MoldState.BATTER_TOP;
          }
          break;
          
        case Tool.SPOON:
          if (mold.state === MoldState.BATTER_BOTTOM) {
            newState.state = MoldState.HAS_BEAN;
          }
          break;
          
        case Tool.HANDLE:
          if (mold.state === MoldState.BATTER_TOP) {
            // Start Cooking
            newState.state = MoldState.CLOSED;
            newState.cookProgress = 0;
            newState.quality = 'RAW';
          } else if (mold.state === MoldState.CLOSED) {
            // Open Mold
            newState.state = MoldState.OPEN;
            // Quality is already determined by update loop
          } else if (mold.state === MoldState.OPEN && mold.quality === 'RAW') {
             // If opened too early, can close again? Or just resets?
             // Let's allow closing again to cook more if raw
             newState.state = MoldState.CLOSED;
          }
          break;
          
        case Tool.PICK:
          if (mold.state === MoldState.OPEN) {
             if (mold.quality === 'PERFECT') {
               if (trayCount < GAME_CONSTANTS.MAX_INVENTORY) {
                 setTrayCount(prev => prev + 1);
                 newState.state = MoldState.EMPTY;
                 newState.cookProgress = 0;
                 setStats(s => ({ ...s, perfectFish: s.perfectFish + 1 }));
               } else {
                 showFeedback("Tray Full!", "text-red-500");
               }
             } else if (mold.quality === 'BURNT') {
               // Discard
               newState.state = MoldState.EMPTY;
               newState.cookProgress = 0;
               setStats(s => ({ ...s, burntFish: s.burntFish + 1, money: Math.max(0, s.money - 50) }));
               showFeedback("Burnt! -50", "text-gray-600");
             } else {
               // Raw - Discard?
                newState.state = MoldState.EMPTY;
                newState.cookProgress = 0;
                showFeedback("Too Raw!", "text-yellow-600");
             }
          }
          break;
      }
      newMolds[index] = newState;
      return newMolds;
    });
  };

  const handleTrayClick = () => {
    if (selectedTool === Tool.BAG && trayCount > 0) {
      if (bagCount < 9) { // Arbitrary bag limit
        setTrayCount(prev => prev - 1);
        setBagCount(prev => prev + 1);
      }
    }
  };

  const handleCustomerClick = () => {
    if (!customer) return;

    if (selectedTool === Tool.BAG) {
       if (bagCount >= customer.orderCount) {
         // Sell
         const earnings = customer.orderCount * GAME_CONSTANTS.PRICE_PER_FISH;
         setBagCount(prev => prev - customer.orderCount);
         setStats(s => ({
            ...s,
            money: s.money + earnings,
            servedCustomers: s.servedCustomers + 1,
            reputation: Math.min(100, s.reputation + 5)
         }));
         setCustomer(null);
         showFeedback(`+${earnings} KRW`, "text-yellow-500");
       } else {
         showFeedback(`Need ${customer.orderCount}! Have ${bagCount}`, "text-red-500");
       }
    }
  };

  const startGame = () => {
    setPhase(GamePhase.PLAYING);
    setStats({
      money: 0,
      reputation: 100,
      servedCustomers: 0,
      burntFish: 0,
      perfectFish: 0,
      day: 1
    });
    setGameTime(GAME_CONSTANTS.TOTAL_GAME_TIME);
    setTrayCount(0);
    setBagCount(0);
    setMolds(Array(6).fill(null).map((_, i) => ({ id: i, state: MoldState.EMPTY, cookProgress: 0, quality: 'RAW' })));
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1') setSelectedTool(Tool.KETTLE);
      if (e.key === '2') setSelectedTool(Tool.SPOON);
      if (e.key === '3') setSelectedTool(Tool.HANDLE);
      if (e.key === '4') setSelectedTool(Tool.PICK);
      if (e.key === '5') setSelectedTool(Tool.BAG);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // --- Renders ---

  if (phase === GamePhase.START) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center font-pixel text-white p-4 select-none">
        <h1 className="text-3xl md:text-5xl text-center mb-8 text-yellow-500 animate-bounce-pixel">
          BUNGEOPPANG TYCOON
        </h1>
        <div className="bg-gray-800 p-6 rounded-lg border-4 border-gray-600 max-w-md w-full text-center">
          <p className="mb-6 text-sm text-gray-300">New & Improved Recipe!</p>
          <div className="text-left text-xs mb-8 space-y-3 bg-gray-900 p-4 rounded">
            <div>1. <span className="text-yellow-400">Kettle</span>: Pour Batter (Base)</div>
            <div>2. <span className="text-red-400">Spoon</span>: Add Red Bean</div>
            <div>3. <span className="text-yellow-400">Kettle</span>: Pour Batter (Cover)</div>
            <div>4. <span className="text-blue-400">Handle</span>: Close & Cook</div>
            <div className="pl-4 text-gray-500 italic">- Wait for smoke -</div>
            <div>5. <span className="text-blue-400">Handle</span>: Open Mold</div>
            <div>6. <span className="text-green-400">Pick</span>: Move to Tray</div>
            <div>7. <span className="text-orange-400">Bag</span>: Click Tray -> Customer</div>
          </div>
          <button 
            onClick={startGame}
            className="w-full bg-red-600 hover:bg-red-500 text-white py-4 text-xl border-b-4 border-red-800 active:border-b-0 active:translate-y-1 transition-all"
          >
            START DAY 1
          </button>
        </div>
      </div>
    );
  }

  if (phase === GamePhase.REPORT) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center font-pixel text-white p-4">
         <div className="bg-white text-black p-8 rounded-lg border-4 border-gray-400 max-w-lg w-full relative shadow-2xl">
            <h2 className="text-2xl mb-6 text-center underline decoration-wavy decoration-red-500">
              DAILY REPORT
            </h2>
            <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
               <div>Revenue:</div>
               <div className="text-right font-bold">{stats.money} KRW</div>
               <div>Served:</div>
               <div className="text-right">{stats.servedCustomers}</div>
               <div>Burnt:</div>
               <div className="text-right text-red-600">{stats.burntFish}</div>
            </div>
            <div className="border-t-2 border-black pt-4 mb-6">
              <h3 className="mb-2 text-blue-800">BOSS SAYS:</h3>
              {isLoadingReport ? (
                <p className="animate-pulse">Analyzing sales...</p>
              ) : (
                <p className="text-xs leading-loose italic bg-gray-100 p-3 rounded">"{aiReport}"</p>
              )}
            </div>
            <button 
              onClick={startGame}
              className="w-full bg-yellow-400 hover:bg-yellow-300 text-black py-3 border-b-4 border-yellow-600 active:translate-y-1"
            >
              NEXT DAY
            </button>
         </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-game-bg font-pixel select-none relative overflow-hidden flex flex-col">
      
      {/* --- HUD --- */}
      <div className="absolute top-0 left-0 w-full p-2 flex justify-between items-start z-30 pointer-events-none">
        <div className="bg-black/80 text-white p-3 rounded-lg border-2 border-white/50 shadow-lg backdrop-blur-sm">
          <div className="text-yellow-400 text-sm mb-1">CASH</div>
          <div className="text-xl">{stats.money.toLocaleString()}</div>
        </div>
        
        <div className="bg-black/80 text-white px-4 py-2 rounded-lg border-2 border-white/50 text-center">
             <div className="text-xs text-gray-400">TIME</div>
             <div className={`text-2xl ${gameTime < 30 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
               {Math.floor(gameTime / 60)}:{(gameTime % 60).toString().padStart(2, '0')}
             </div>
        </div>
      </div>

      {/* --- Game World --- */}
      <div className="flex-1 relative flex flex-col justify-end pb-2">
        
        {/* Environment */}
        <div className="absolute inset-0 z-0 bg-[#87CEEB]">
            <div className="absolute top-10 right-10 w-16 h-16 bg-yellow-400 rounded-full border-4 border-yellow-600 animate-bounce-pixel"></div>
            <div className="absolute bottom-0 w-full h-1/2 bg-[#555] border-t-8 border-[#333]"></div>
        </div>

        {/* Customer Layer */}
        <div className="w-full h-1/2 relative z-10 flex justify-center pointer-events-auto">
            {customer && (
              <CustomerComponent 
                customer={customer} 
                onClick={handleCustomerClick} 
              />
            )}
             {/* Feedback Text */}
            {feedbackMessage && (
               <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xl md:text-3xl font-bold ${feedbackMessage.color} animate-bounce-pixel z-50 text-shadow-white whitespace-nowrap`}>
                 {feedbackMessage.msg}
               </div>
            )}
        </div>

        {/* Workstation */}
        <div className="w-full bg-bungeoppang-dark border-t-4 border-black p-2 z-20 shadow-2xl relative">
          
          <div className="max-w-6xl mx-auto grid grid-cols-12 gap-4">
            
            {/* Left: Tools */}
            <div className="col-span-12 md:col-span-8">
               {/* Tool Bar */}
              <div className="flex justify-center gap-2 mb-4 bg-[#654321] p-2 rounded-lg inner-shadow shadow-inner overflow-x-auto">
                <ToolButton tool={Tool.KETTLE} active={selectedTool === Tool.KETTLE} onClick={setSelectedTool} icon={<IconKettle className="w-6 h-6 md:w-8 md:h-8"/>} label="BATTER" shortcut="1" />
                <ToolButton tool={Tool.SPOON} active={selectedTool === Tool.SPOON} onClick={setSelectedTool} icon={<IconSpoon className="w-6 h-6 md:w-8 md:h-8 text-red-800"/>} label="BEAN" shortcut="2" />
                <ToolButton tool={Tool.HANDLE} active={selectedTool === Tool.HANDLE} onClick={setSelectedTool} icon={<IconHandle className="w-6 h-6 md:w-8 md:h-8 text-blue-300"/>} label="TURN" shortcut="3" />
                <ToolButton tool={Tool.PICK} active={selectedTool === Tool.PICK} onClick={setSelectedTool} icon={<IconPick className="w-6 h-6 md:w-8 md:h-8 text-gray-700"/>} label="PICK" shortcut="4" />
                
                {/* Bag Tool with Counter */}
                <div className="relative">
                  <ToolButton tool={Tool.BAG} active={selectedTool === Tool.BAG} onClick={setSelectedTool} icon={<IconBag className="w-6 h-6 md:w-8 md:h-8 text-yellow-800"/>} label="SERVE" shortcut="5" />
                  {bagCount > 0 && (
                    <div className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center border-2 border-white text-xs animate-bounce">
                      {bagCount}
                    </div>
                  )}
                </div>
              </div>

              {/* Molds Grid */}
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2 bg-black/30 p-4 rounded-lg">
                {molds.map((mold, idx) => (
                  <div 
                    key={mold.id}
                    onClick={() => handleMoldClick(idx)}
                    className={`
                      aspect-[1.5/1] bg-gray-800 rounded border-4 relative cursor-pointer overflow-hidden group transition-all
                      ${mold.state === MoldState.EMPTY ? 'border-gray-600' : 'border-gray-700'}
                      ${selectedTool === Tool.HANDLE && mold.state === MoldState.CLOSED ? 'hover:border-blue-400' : ''}
                      ${selectedTool === Tool.PICK && mold.state === MoldState.OPEN ? 'hover:border-green-400' : ''}
                    `}
                  >
                    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle,_transparent_20%,_#000_20%)] bg-[length:4px_4px]"></div>

                    {mold.state === MoldState.CLOSED ? (
                       <div className="w-full h-full p-1 relative">
                          <ClosedMoldShape />
                          {/* Cooking Smoke */}
                          {mold.cookProgress > 50 && (
                             <div className="absolute -top-4 left-1/2 flex gap-1 transform -translate-x-1/2">
                               <div className="w-2 h-2 bg-white/50 rounded-full animate-rise" style={{animationDelay: '0s'}}></div>
                               <div className="w-2 h-2 bg-white/50 rounded-full animate-rise" style={{animationDelay: '0.5s'}}></div>
                             </div>
                          )}
                       </div>
                    ) : (
                       <div className="w-full h-full p-2">
                          <FishShape state={mold.state} quality={mold.quality} />
                       </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Tray / Inventory */}
            <div className="col-span-12 md:col-span-4 bg-[#5c4033] rounded-lg border-4 border-[#3e2b22] p-2 flex flex-col">
               <div className="text-center text-[#d2b48c] mb-2 text-xs border-b border-[#3e2b22] pb-1">FRESH TRAY ({trayCount}/{GAME_CONSTANTS.MAX_INVENTORY})</div>
               <div 
                  className={`flex-1 bg-[#2a1d17] rounded inner-shadow grid grid-cols-3 gap-2 p-2 content-start min-h-[100px] cursor-pointer ${selectedTool === Tool.BAG ? 'hover:bg-[#3a2d27] ring-2 ring-yellow-500' : ''}`}
                  onClick={handleTrayClick}
                >
                  {Array.from({ length: trayCount }).map((_, i) => (
                    <div key={i} className="animate-bounce-pixel" style={{ animationDelay: `${i * 0.1}s` }}>
                       <svg viewBox="0 0 100 60" className="w-full drop-shadow-md">
                         <path d="M85,30 L100,10 L100,50 Z" fill="#D2691E" stroke="#222" strokeWidth="2" />
                         <ellipse cx="45" cy="30" rx="45" ry="25" fill="#D2691E" stroke="#222" strokeWidth="2" />
                         <circle cx="25" cy="20" r="3" fill="#000" opacity="0.5" />
                       </svg>
                    </div>
                  ))}
                  {trayCount === 0 && (
                    <div className="col-span-3 text-center text-white/20 text-xs mt-4">Empty</div>
                  )}
               </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}