import React from 'react';

// Kettle Icon
export const IconKettle = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M4 6h16v2H4zm2 2h12v10c0 1.1-.9 2-2 2H8c-1.1 0-2-.9-2-2V8zm14-4h-2V2h2v2zM2 6h2v2H2V6z" />
  </svg>
);

// Spoon Icon
export const IconSpoon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
     <path d="M12 2C8.686 2 6 4.686 6 8v6c0 3.314 2.686 6 6 6s6-2.686 6-6V8c0-3.314-2.686-6-6-6zm-1 16h2v4h-2v-4z"/>
  </svg>
);

// Handle/Rotate Icon
export const IconHandle = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>
    <path d="M16.5 12c0-2.48-2.02-4.5-4.5-4.5-2.48 0-4.5 2.02-4.5 4.5 0 2.48 2.02 4.5 4.5 4.5 2.48 0 4.5-2.02 4.5-4.5z" opacity="0.3"/>
  </svg>
);

// Pick Icon
export const IconPick = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M19.41 7.41l-1.41-1.41-1.42 1.41 2.83 2.83 1.41-1.41c.78-.78.78-2.05 0-2.83l-1.41-1.41zM2.7 13.59c-.39.39-.39 1.02 0 1.41l3.07 3.07c.39.39 1.02.39 1.41 0l11.43-11.43-4.48-4.48L2.7 13.59z"/>
  </svg>
);

// Bag Icon
export const IconBag = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M19 6h-4V4c0-1.1-.9-2-2-2h-2c-1.1 0-2 .9-2 2v2H5c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-8-2h2v2h-2V4zm8 16H5V8h14v12z"/>
  </svg>
);

// Simple closed mold visual
export const ClosedMoldShape = () => (
  <div className="w-full h-full bg-[#2a2a2a] rounded flex items-center justify-center border-4 border-[#1a1a1a] shadow-inner relative overflow-hidden">
     {/* Iron texture patterns */}
     <div className="absolute top-2 left-2 w-2 h-2 rounded-full bg-[#111] opacity-50"></div>
     <div className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-[#111] opacity-50"></div>
     <div className="w-3/4 h-1 bg-[#111] rounded"></div>
     <div className="absolute w-1 h-3/4 bg-[#111] rounded"></div>
  </div>
);

// Fish SVG for the molds
export const FishShape = ({ state, quality }: { state: string, quality: 'RAW' | 'PERFECT' | 'BURNT' }) => {
  let fill = '#333'; 
  let stroke = '#222';
  
  if (state === 'BATTER_BOTTOM' || state === 'HAS_BEAN' || state === 'BATTER_TOP') {
    fill = '#FFFACD'; // Raw Batter
  } else if (state === 'OPEN') {
    if (quality === 'RAW') fill = '#FFFACD'; // Should not happen often if logic correct
    else if (quality === 'PERFECT') fill = '#D2691E'; // Golden Brown
    else if (quality === 'BURNT') fill = '#2F1B1B'; // Burnt
  }

  // Opacity for bottom layer only
  const opacity = (state === 'BATTER_BOTTOM' || state === 'HAS_BEAN') ? 0.7 : 1;

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg viewBox="0 0 100 60" className="w-[90%] h-[90%] drop-shadow-md" style={{ opacity }}>
        {/* Tail */}
        <path d="M85,30 L100,10 L100,50 Z" fill={fill} stroke={stroke} strokeWidth="2" />
        {/* Body */}
        <ellipse cx="45" cy="30" rx="45" ry="25" fill={fill} stroke={stroke} strokeWidth="2" />
        {/* Detail: Eye */}
        <circle cx="25" cy="20" r="3" fill="#000" opacity={state === 'EMPTY' ? 0 : 0.5} />
        {/* Detail: Scales */}
        <path d="M40,20 Q45,20 45,25 T50,30" fill="none" stroke="#000" strokeWidth="1" opacity={state === 'EMPTY' ? 0 : 0.2} />
        <path d="M50,20 Q55,20 55,25 T60,30" fill="none" stroke="#000" strokeWidth="1" opacity={state === 'EMPTY' ? 0 : 0.2} />
      </svg>
      
      {/* Bean Overlay */}
      {(state === 'HAS_BEAN' || state === 'BATTER_TOP') && (
        <div className={`absolute w-8 h-4 bg-bean-red rounded-full opacity-90 border-2 border-black/20 top-1/2 left-1/3 -translate-y-1/2 ${state === 'BATTER_TOP' ? 'opacity-30' : ''}`} />
      )}
      
      {/* Smoke for burnt */}
      {state === 'OPEN' && quality === 'BURNT' && (
         <div className="absolute -top-4 text-gray-400 text-xs animate-bounce font-pixel">
           X_X
         </div>
      )}
    </div>
  );
};