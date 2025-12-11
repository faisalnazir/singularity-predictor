import { For, createSignal } from 'solid-js';
import { LEVERS, LEVER_CATEGORIES, SCENARIOS } from '../data/content';

export default function ControlPanel(props) {
  const [activeTab, setActiveTab] = createSignal('parameters'); // 'parameters' or 'scenarios'

  function getLeverValueClass(value) {
    if (value > 0) return 'text-green-500 font-bold';
    if (value < 0) return 'text-red-500 font-bold';
    return 'text-slate-400';
  }

  function formatLeverValue(value) {
    return value > 0 ? `+${value}` : value.toString();
  }

  const leversByCategory = () => {
    const groups = {};
    LEVERS.forEach(lever => {
      if (!groups[lever.category]) groups[lever.category] = [];
      groups[lever.category].push(lever);
    });
    return groups;
  };

  return (
    <div class="h-full flex flex-col bg-[#05050a]/95 border-l border-white/10 backdrop-blur-md">
      {/* Mobile/Tablet Tabs */}
      <div class="flex border-b border-white/10 p-2 md:hidden">
        <button 
          class={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab() === 'parameters' ? 'bg-white/10 text-white' : 'text-slate-400'}`}
          onClick={() => setActiveTab('parameters')}
        >
          Parameters
        </button>
        <button 
          class={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab() === 'scenarios' ? 'bg-white/10 text-white' : 'text-slate-400'}`}
          onClick={() => setActiveTab('scenarios')}
        >
          Scenarios
        </button>
      </div>

      <div class="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6">
        
        {/* Header with Reset */}
        <div class="flex justify-between items-center mb-2">
          <h2 class="text-sm font-bold uppercase tracking-wider text-slate-400">
            Control Center
          </h2>
          <button 
            onClick={props.resetLevers}
            class="px-3 py-1 text-xs bg-white/5 hover:bg-white/10 border border-white/10 rounded-full transition-colors text-slate-300"
          >
            ↺ Reset All
          </button>
        </div>

        {/* Scenarios Section (Visible on Desktop or when tab is active) */}
        <div class={`space-y-3 ${(activeTab() === 'scenarios' || 'md:block') ? 'block' : 'hidden md:block'}`}>
          <h3 class="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-3">Scenarios</h3>
          <div class="grid grid-cols-1 gap-2">
            <For each={Object.values(SCENARIOS)}>
              {(s) => (
                <button
                  class={`w-full text-left p-3 rounded-xl border transition-all duration-200 group relative overflow-hidden
                    ${props.selectedScenario === s.id 
                      ? 'bg-gradient-to-br from-cyan-500/10 to-purple-500/10 border-cyan-500/30 shadow-[0_0_15px_rgba(0,240,255,0.1)]' 
                      : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10'
                    }`}
                  onClick={() => props.onSelectScenario(s)}
                >
                  <div class="flex items-center gap-3 relative z-10">
                    <span class="text-xl">{s.icon}</span>
                    <div>
                      <div class={`text-sm font-bold ${props.selectedScenario === s.id ? 'text-cyan-400' : 'text-slate-200'}`}>
                        {s.title}
                      </div>
                      <div class="text-[10px] text-slate-400 leading-tight mt-0.5">
                        {s.description.substring(0, 60)}...
                      </div>
                    </div>
                  </div>
                </button>
              )}
            </For>
          </div>
        </div>

        {/* Parameters Section */}
        <div class={`space-y-6 ${(activeTab() === 'parameters' || 'md:block') ? 'block' : 'hidden md:block'}`}>
          <div class="h-px bg-white/10 w-full hidden md:block"></div>
          
          <For each={Object.entries(leversByCategory())}>
            {([categoryId, categoryLevers]) => (
              <div class="space-y-3">
                <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: LEVER_CATEGORIES[categoryId].color }}>
                  <span>{LEVER_CATEGORIES[categoryId].icon}</span>
                  <span>{LEVER_CATEGORIES[categoryId].label}</span>
                </div>
                
                <div class="space-y-4 bg-white/5 rounded-xl p-3 border border-white/5">
                  <For each={categoryLevers}>
                    {(lever) => (
                      <div class="group">
                        <div class="flex justify-between items-center mb-1.5">
                          <label class="text-xs font-medium text-slate-300 group-hover:text-white transition-colors">
                            {lever.label}
                          </label>
                          <span class={`text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/30 ${getLeverValueClass(props.levers[lever.id])}`}>
                            {formatLeverValue(props.levers[lever.id])}
                          </span>
                        </div>
                        <div class="relative h-6 flex items-center">
                          <input
                            type="range"
                            min={lever.min}
                            max={lever.max}
                            step="1"
                            value={props.levers[lever.id]}
                            onInput={(e) => props.onUpdateLever(lever.id, e.target.value)}
                            class="w-full absolute z-20 opacity-0 cursor-pointer h-full"
                          />
                          {/* Custom Slider Track */}
                          <div class="w-full h-1 bg-white/10 rounded-full overflow-hidden relative z-10">
                            <div 
                              class="h-full bg-gradient-to-r from-cyan-500 to-purple-500"
                              style={{ width: `${((props.levers[lever.id] - lever.min) / (lever.max - lever.min)) * 100}%` }}
                            ></div>
                          </div>
                          {/* Custom Thumb (Visual only, aligned via CSS later or just rely on native for now with better styling) */}
                          <div 
                            class="absolute h-3 w-3 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)] pointer-events-none z-10 transition-all duration-75"
                            style={{ left: `calc(${((props.levers[lever.id] - lever.min) / (lever.max - lever.min)) * 100}% - 6px)` }}
                          ></div>
                        </div>
                      </div>
                    )}
                  </For>
                </div>
              </div>
            )}
          </For>
        </div>

      </div>
    </div>
  );
}