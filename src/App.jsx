import { createSignal, createEffect, onMount, createMemo } from 'solid-js';
import { LEVERS, SCENARIOS, INFO_TABS } from './data/content';
import {
  calculateTimeline,
  generateMilestones,
  determineScenario,
} from './utils/timelineCalculator';
import { throttle } from './utils/helpers';

// Import new components
import Header from './components/Header';
import SingularityGraph from './components/SingularityGraph';
import ControlPanel from './components/ControlPanel';
import LearnOverlay from './components/LearnOverlay';
import HistoryOverlay from './components/HistoryOverlay'; // If you decide to add a separate history overlay

function App() {
  // State
  const [levers, setLevers] = createSignal({ ...SCENARIOS.race.presets });
  const [scenario, setScenario] = createSignal('race');
  const [selectedScenario, setSelectedScenario] = createSignal('race');
  const [showLearn, setShowLearn] = createSignal(false);
  const [activeLearnTab, setActiveLearnTab] = createSignal('singularity');
  const [showHistory, setShowHistory] = createSignal(false);
  const [historyFilter, setHistoryFilter] = createSignal('all');

  // Memoized calculations
  const calculatedTimeline = createMemo(() => {
    const currentLevers = levers();
    return calculateTimeline(currentLevers);
  });

  const determinedScenario = createMemo(() => {
    return determineScenario(levers());
  });

  const trajectoryData = createMemo(() => {
    // Simple quadratic curve: y = x² (normalized) for visualization
    const tl = calculatedTimeline();
    const currentYear = 2025.95;
    const singularityYear = tl.asiYear + 3; // Singularity ~3 years after ASI
    const points = [];

    const startY = 0.12; // Starting capability (current)
    const endY = 0.95; // End capability (singularity)

    for (let year = currentYear; year <= singularityYear + 5; year += 0.3) { // Extend a bit beyond singularity for smooth curve
      const t = (year - currentYear) / (singularityYear - currentYear);
      const y = startY + (endY - startY) * t * t;
      points.push({ x: year, y: Math.min(y, 1.1) }); // Cap y at 1.1 for display
    }
    return points;
  });

  const milestones = createMemo(() => {
    const tl = calculatedTimeline();
    return generateMilestones(tl.agiYear, tl.superYear, tl.asiYear);
  });

  // Effects
  createEffect(() => {
    setScenario(determinedScenario());
  });

  // Handlers
  const updateLever = throttle((id, value) => {
    setLevers(prev => ({ ...prev, [id]: parseFloat(value) }));
    setSelectedScenario(null); // Deselect scenario if custom changes are made
  }, 50);

  function resetLevers() {
    setLevers(LEVERS.reduce((acc, lever) => {
      acc[lever.id] = lever.default;
      return acc;
    }, {}));
    setSelectedScenario(null);
  }

  function applyScenario(s) {
    if (selectedScenario() === s.id) {
      // If same scenario clicked, deselect and reset
      resetLevers();
    } else {
      setSelectedScenario(s.id);
      if (s.presets) setLevers({ ...s.presets });
    }
  }

  // --- Mobile Controls State ---
  const [showMobileControls, setShowMobileControls] = createSignal(false);

  return (
    <div class="app-container">
      <Header 
        timeline={calculatedTimeline()} 
        scenario={scenario()} 
        onToggleLearn={() => setShowLearn(!showLearn())}
        onToggleHistory={() => setShowHistory(!showHistory())} // Add this if you want history in Header
      />

      <main class="relative flex flex-col md:flex-row flex-grow w-full h-full">
        {/* Main Graph Area */}
        <div class="flex-grow min-h-0"> {/* min-h-0 to allow flex-grow to shrink it */}
          <SingularityGraph
            timeline={calculatedTimeline()}
            trajectory={trajectoryData()}
            milestones={milestones()}
          />
        </div>

        {/* Desktop Control Panel */}
        <div class="hidden md:block flex-shrink-0 w-80 lg:w-96">
          <ControlPanel
            levers={levers()}
            onUpdateLever={updateLever}
            resetLevers={resetLevers}
            selectedScenario={selectedScenario()}
            onSelectScenario={applyScenario}
          />
        </div>
        
        {/* Mobile Control Toggle Button */}
        <button 
          class="md:hidden fixed bottom-4 right-4 z-50 p-3 rounded-full bg-cyan-600 text-white shadow-lg hover:bg-cyan-500 transition-colors"
          onClick={() => setShowMobileControls(!showMobileControls())}
        >
          ⚙️
        </button>

        {/* Mobile Control Panel (Drawer) */}
        <div 
          class={`fixed inset-y-0 right-0 w-full sm:w-80 bg-[#05050a]/95 border-l border-white/10 backdrop-blur-md z-50 transform transition-transform duration-300 ease-in-out
            ${showMobileControls() ? 'translate-x-0' : 'translate-x-full'} md:hidden`}
        >
          <div class="flex justify-between items-center p-4 border-b border-white/10">
            <h2 class="text-lg font-bold text-white">Controls</h2>
            <button 
              onClick={() => setShowMobileControls(false)}
              class="p-2 bg-white/5 hover:bg-white/10 rounded-full text-white/70 hover:text-white transition-colors"
            >
              ×
            </button>
          </div>
          <ControlPanel
            levers={levers()}
            onUpdateLever={updateLever}
            resetLevers={resetLevers}
            selectedScenario={selectedScenario()}
            onSelectScenario={applyScenario}
          />
        </div>
      </main>

      <LearnOverlay
        showLearn={showLearn()}
        onClose={() => setShowLearn(false)}
        activeTab={activeLearnTab()}
        onSetActiveTab={setActiveLearnTab}
      />

      {/* Example for HistoryOverlay integration */}
      {/* <HistoryOverlay 
        showHistory={showHistory()}
        onClose={() => setShowHistory(false)}
        historyFilter={historyFilter()}
        onSetHistoryFilter={setHistoryFilter}
      /> */}
    </div>
  );
}

export default App;