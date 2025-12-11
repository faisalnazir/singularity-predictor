import { Show, For } from 'solid-js';
import { INFO_TABS } from '../data/content';

export default function LearnOverlay(props) {
  return (
    <Show when={props.showLearn}>
      <div class="fixed inset-0 z-[100] bg-[#030305]/95 backdrop-blur-xl flex flex-col p-4 sm:p-6 lg:p-8">
        <div class="flex items-center justify-between pb-4 sm:pb-6 border-b border-white/10 mb-6">
          <div class="flex items-center gap-3">
            <span class="text-3xl">📚</span>
            <h2 class="text-xl sm:text-2xl font-bold text-white">Understanding AI Futures</h2>
          </div>
          <button
            onClick={props.onClose}
            class="p-2.5 sm:p-3 bg-white/5 hover:bg-white/10 rounded-full text-white/70 hover:text-white transition-colors text-xl"
          >
            ×
          </button>
        </div>

        <div class="flex-grow flex flex-col lg:flex-row gap-6 overflow-hidden">
          {/* Tabs Navigation */}
          <nav class="flex-shrink-0 lg:w-48 xl:w-64 flex lg:flex-col gap-2 p-1 bg-white/5 rounded-xl self-start overflow-x-auto custom-scrollbar-horizontal lg:overflow-y-auto lg:custom-scrollbar-vertical">
            <For each={INFO_TABS}>
              {(tab) => (
                <button
                  onClick={() => props.onSetActiveTab(tab.id)}
                  class={`flex-shrink-0 px-4 py-2 text-sm font-medium rounded-lg transition-colors text-nowrap
                    ${props.activeTab === tab.id ? 'bg-white/15 text-white shadow' : 'text-slate-400 hover:text-white/80'}`}
                >
                  {tab.label}
                </button>
              )}
            </For>
          </nav>

          {/* Tab Content */}
          <div class="flex-grow overflow-y-auto custom-scrollbar p-4 bg-white/5 rounded-xl border border-white/10">
            <For each={INFO_TABS}>
              {(tab) => (
                <Show when={props.activeTab === tab.id}>
                  <article class="prose prose-invert max-w-none">
                    <h3 class="text-xl sm:text-2xl font-bold text-white mb-4">{tab.content.title}</h3>
                    <For each={tab.content.paragraphs}>
                      {(p) => <p class="text-slate-300 leading-relaxed">{p}</p>}
                    </For>

                    <Show when={tab.content.bullets}>
                      <ul class="list-disc list-inside text-slate-300 space-y-1 mt-4">
                        <For each={tab.content.bullets}>{(bullet) => <li>{bullet}</li>}</For>
                      </ul>
                    </Show>

                    <Show when={tab.content.categories}>
                      <div class="grid md:grid-cols-2 gap-6 mt-8">
                        <For each={tab.content.categories}>
                          {(cat) => (
                            <div class="bg-black/20 p-4 rounded-lg border border-white/5" style={{ 'border-color': cat.color }}>
                              <div class="flex items-center gap-2 mb-3">
                                <span class="text-xl" style={{ color: cat.color }}>{cat.icon}</span>
                                <h4 class="text-lg font-semibold text-white" style={{ color: cat.color }}>{cat.name}</h4>
                              </div>
                              <div class="space-y-3">
                                <For each={cat.items}>
                                  {(item) => (
                                    <div>
                                      <h5 class="text-sm font-medium text-white">{item.name}</h5>
                                      <p class="text-xs text-slate-400 leading-normal">{item.desc}</p>
                                    </div>
                                  )}
                                </For>
                              </div>
                            </div>
                          )}
                        </For>
                      </div>
                    </Show>
                  </article>
                </Show>
              )}
            </For>
          </div>
        </div>
      </div>
    </Show>
  );
}
