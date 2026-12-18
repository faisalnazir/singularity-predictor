import { For, createSignal } from 'solid-js';
import { LEVERS, LEVER_CATEGORIES, SCENARIOS } from '../data/content';

export default function ControlPanel(props) {
  const [activeTab, setActiveTab] = createSignal('parameters');

  function getLeverValueStyle(value) {
    if (value > 0) return { color: '#c8ff00', fontWeight: '700' };
    if (value < 0) return { color: '#ef4444', fontWeight: '700' };
    return { color: '#737373' };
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
    <div class="control-panel">
      <div class="control-tabs">
        <button 
          class={`control-tab ${activeTab() === 'parameters' ? 'active' : ''}`}
          onClick={() => setActiveTab('parameters')}
        >
          Parameters
        </button>
        <button 
          class={`control-tab ${activeTab() === 'scenarios' ? 'active' : ''}`}
          onClick={() => setActiveTab('scenarios')}
        >
          Scenarios
        </button>
      </div>

      <div class="control-content">
        <div class="control-header">
          <span class="control-title">Control Center</span>
          <button class="reset-btn" onClick={props.resetLevers}>
            ↺ Reset
          </button>
        </div>

        <div class={`section ${activeTab() === 'scenarios' ? '' : 'section-hidden'}`}>
          <div class="section-label">Scenarios</div>
          <div class="scenarios-list">
            <For each={Object.values(SCENARIOS)}>
              {(s) => (
                <button
                  class={`scenario-btn ${props.selectedScenario === s.id ? 'active' : ''}`}
                  onClick={() => props.onSelectScenario(s)}
                >
                  <span class="scenario-icon">{s.icon}</span>
                  <div class="scenario-info">
                    <div class="scenario-title">{s.title}</div>
                    <div class="scenario-desc">{s.description.substring(0, 50)}...</div>
                  </div>
                </button>
              )}
            </For>
          </div>
        </div>

        <div class={`section ${activeTab() === 'parameters' ? '' : 'section-hidden'}`}>
          <For each={Object.entries(leversByCategory())}>
            {([categoryId, categoryLevers]) => (
              <div class="lever-group">
                <div class="lever-category" style={{ color: LEVER_CATEGORIES[categoryId].color }}>
                  <span>{LEVER_CATEGORIES[categoryId].icon}</span>
                  <span>{LEVER_CATEGORIES[categoryId].label}</span>
                </div>
                
                <div class="lever-list">
                  <For each={categoryLevers}>
                    {(lever) => (
                      <div class="lever-item">
                        <div class="lever-header">
                          <label class="lever-label">{lever.label}</label>
                          <span class="lever-value" style={getLeverValueStyle(props.levers[lever.id])}>
                            {formatLeverValue(props.levers[lever.id])}
                          </span>
                        </div>
                        <div class="slider-track">
                          <input
                            type="range"
                            min={lever.min}
                            max={lever.max}
                            step="1"
                            value={props.levers[lever.id]}
                            onInput={(e) => props.onUpdateLever(lever.id, e.target.value)}
                            class="slider-input"
                          />
                          <div class="slider-fill" style={{ width: `${((props.levers[lever.id] - lever.min) / (lever.max - lever.min)) * 100}%` }}></div>
                          <div class="slider-thumb" style={{ left: `calc(${((props.levers[lever.id] - lever.min) / (lever.max - lever.min)) * 100}% - 8px)` }}></div>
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