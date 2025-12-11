import { Show } from 'solid-js';
import { getTimeRemaining } from '../utils/timelineCalculator';
import ShareButton from './ShareButton';

export default function Header(props) {
  const getSingularityYear = (asiYear) => asiYear + 3;

  return (
    <header class="relative z-50 flex flex-col md:flex-row items-center justify-between px-6 py-4 bg-gradient-to-b from-[#030305] to-transparent pointer-events-none">
      {/* Left: Logo */}
      <div class="pointer-events-auto flex items-center gap-3 mb-4 md:mb-0">
        <div class="text-2xl font-bold tracking-tighter">
          <span class="bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">Singularity</span>
          <span class="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500 ml-1">Predictor</span>
        </div>
        <div class="hidden sm:block px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-slate-400">
          v2.0
        </div>
      </div>

      {/* Center: Predictions (Floating Bar) */}
      <div class="pointer-events-auto md:absolute md:left-1/2 md:-translate-x-1/2 flex items-stretch gap-2 p-1.5 bg-[#0f0f19]/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl">
        <PredictionItem 
          label="AGI" 
          year={props.timeline.agiYear} 
          color="text-cyan-400"
          glow="shadow-cyan-400/20"
        />
        <div class="w-px bg-white/5 my-2"></div>
        <PredictionItem 
          label="ASI" 
          year={props.timeline.asiYear} 
          color="text-purple-400"
          glow="shadow-purple-400/20"
        />
        <div class="w-px bg-white/5 my-2"></div>
        <PredictionItem 
          label="Singularity" 
          year={getSingularityYear(props.timeline.asiYear)} 
          color="text-pink-500"
          glow="shadow-pink-500/30"
          highlight
        />
      </div>

      {/* Right: Controls */}
      <div class="pointer-events-auto flex items-center gap-3 mt-4 md:mt-0">
        <ShareButton timeline={props.timeline} scenario={props.scenario} />
        
        <button
          onClick={() => props.onToggleLearn()}
          class="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-sm font-medium transition-all hover:-translate-y-0.5"
        >
          <span>📚</span>
          <span class="hidden sm:inline">Learn</span>
        </button>
        
        <a
          href="https://ko-fi.com/X8X81PXBH2"
          target="_blank"
          rel="noopener noreferrer"
          class="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-rose-500/20 to-orange-500/20 hover:from-rose-500/30 hover:to-orange-500/30 border border-rose-500/30 rounded-full text-sm font-medium transition-all hover:-translate-y-0.5 text-rose-200 no-underline"
        >
          <span>☕</span>
          <span class="hidden sm:inline">Support</span>
        </a>
      </div>
    </header>
  );
}

function PredictionItem(props) {
  return (
    <div class={`flex flex-col items-center justify-center px-4 py-1 rounded-xl transition-all ${props.highlight ? 'bg-gradient-to-br from-pink-500/10 to-purple-600/10 border border-pink-500/20' : 'hover:bg-white/5'}`}>
      <span class="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-0.5">{props.label}</span>
      <div class={`text-xl md:text-2xl font-black tabular-nums tracking-tight leading-none ${props.color} drop-shadow-[0_0_10px_rgba(0,0,0,0.5)]`}>
        {Math.round(props.year)}
      </div>
      <span class="text-[10px] font-mono text-slate-500 mt-0.5">
        {getTimeRemaining(props.year)}
      </span>
    </div>
  );
}