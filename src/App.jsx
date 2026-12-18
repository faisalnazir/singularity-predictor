import { createSignal, createEffect, createMemo } from 'solid-js';
import { LEVERS, SCENARIOS } from './data/content';
import {
  calculateTimeline,
  generateMilestones,
  determineScenario,
} from './utils/timelineCalculator';
import { throttle } from './utils/helpers';

import SpaceJourney from './components/SpaceJourney';
import ControlPanel from './components/ControlPanel';
import LearnOverlay from './components/LearnOverlay';

function App() {
  const [levers, setLevers] = createSignal({ ...SCENARIOS.race.presets });
  const [scenario, setScenario] = createSignal('race');
  const [selectedScenario, setSelectedScenario] = createSignal('race');
  const [showLearn, setShowLearn] = createSignal(false);
  const [activeLearnTab, setActiveLearnTab] = createSignal('singularity');
  const [showParams, setShowParams] = createSignal(true);

  const calculatedTimeline = createMemo(() => calculateTimeline(levers()));
  const determinedScenario = createMemo(() => determineScenario(levers()));

  const trajectoryData = createMemo(() => {
    const tl = calculatedTimeline();
    const currentYear = 2025.95;
    const singularityYear = tl.asiYear + 3;
    const points = [];

    const startY = 0.12;
    const endY = 0.95;

    for (let year = currentYear; year <= singularityYear + 5; year += 0.3) {
      const t = (year - currentYear) / (singularityYear - currentYear);
      const y = startY + (endY - startY) * t * t;
      points.push({ x: year, y: Math.min(y, 1.1) });
    }
    return points;
  });

  const milestones = createMemo(() => {
    const tl = calculatedTimeline();
    return generateMilestones(tl.agiYear, tl.superYear, tl.asiYear);
  });

  createEffect(() => {
    setScenario(determinedScenario());
  });

  const updateLever = throttle((id, value) => {
    setLevers(prev => ({ ...prev, [id]: parseFloat(value) }));
    setSelectedScenario(null);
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
      resetLevers();
    } else {
      setSelectedScenario(s.id);
      if (s.presets) setLevers({ ...s.presets });
    }
  }

  const tl = calculatedTimeline();

  return (
    <div class="app-layout">
      <header class="app-header">
        <div class="header-left">
          <h1 class="app-title">Singularity Predictor</h1>
          <div class="prediction-badges">
            <div class="badge badge-agi">
              <span class="badge-label">AGI</span>
              <span class="badge-year">{Math.round(tl.agiYear)}</span>
            </div>
            <div class="badge badge-asi">
              <span class="badge-label">ASI</span>
              <span class="badge-year">{Math.round(tl.asiYear)}</span>
            </div>
            <div class="badge badge-singularity">
              <span class="badge-label">Singularity</span>
              <span class="badge-year">{Math.round(tl.asiYear + 3)}</span>
            </div>
          </div>
        </div>
        <div class="header-actions">
          <button class="btn-ghost" onClick={() => setShowLearn(!showLearn())}>
            📚 Learn
          </button>
          <button class="btn-ghost" onClick={() => setShowParams(!showParams())}>
            ⚙️ Parameters
          </button>
        </div>
      </header>

      <main class="app-main">
        <div class="graph-area">
          <SpaceJourney
            timeline={calculatedTimeline()}
            levers={levers()}
          />
        </div>

        <div class={`params-panel ${showParams() ? 'open' : ''}`}>
          <div class="params-header">
            <h2>Parameters</h2>
            <button class="btn-close" onClick={() => setShowParams(false)}>×</button>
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
    </div>
  );
}

export default App;