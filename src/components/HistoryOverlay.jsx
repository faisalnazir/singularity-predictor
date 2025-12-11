import { Show, For, onMount, createEffect, onCleanup } from 'solid-js';
import * as d3 from 'd3';
import { AI_HISTORY, CATEGORY_COLORS } from '../data/history';
import { LEVER_CATEGORIES } from '../data/content'; // Using LEVER_CATEGORIES for history filters
import { throttle } from '../utils/helpers';


export default function HistoryOverlay(props) {
    let timelineSvgRef;
    let historyWrapperRef;
    const [hoveredEvent, setHoveredEvent] = createSignal(null);

    // Re-render timeline when filter changes or overlay opens
    createEffect(() => {
        if (props.showHistory) {
            // Delay to ensure DOM is ready and element dimensions are correct
            setTimeout(() => initTimelineChart(), 100); 
        }
    });

    createEffect(() => {
        // Trigger re-render if filter changes while history is open
        if (props.showHistory && timelineSvgRef) {
            initTimelineChart();
        }
    });

    onMount(() => {
        window.addEventListener('resize', throttle(initTimelineChart, 150));
    });

    onCleanup(() => {
        window.removeEventListener('resize', throttle(initTimelineChart, 150));
    });


    function initTimelineChart() {
        if (!timelineSvgRef) return;

        // Clear existing SVG content
        d3.select(timelineSvgRef).selectAll('*').remove();

        const container = timelineSvgRef.parentElement;
        const width = container.scrollWidth; // Use scrollWidth for content width
        const height = container.clientHeight; // Use clientHeight for visible height

        const margin = { top: 40, right: 50, bottom: 60, left: 50 };
        const innerWidth = width - margin.left - margin.right;
        const innerHeight = height - margin.top - margin.bottom;

        const svg = d3.select(timelineSvgRef)
            .attr('width', width)
            .attr('height', height);

        const g = svg.append('g')
            .attr('transform', `translate(${margin.left},${margin.top})`);

        // Scales
        const xScale = d3.scaleLinear()
            .domain([1950, 2026]) // Up to current year
            .range([0, innerWidth]);

        const yScale = d3.scaleLinear()
            .domain([0, 1]) // Represents capability from low to high
            .range([innerHeight, 0]);

        // Historical capability curve (slow exponential growth)
        const historicalData = [];
        for (let year = 1950; year <= 2026; year += 0.5) {
            const t = (year - 1950) / (2026 - 1950);
            // Adjusted curve for better visual representation
            const y = 0.02 + 0.15 * Math.pow(t, 1.5); 
            historicalData.push({ x: year, y });
        }

        // --- DRAW CURVE ---
        const line = d3.line()
            .x(d => xScale(d.x))
            .y(d => yScale(d.y))
            .curve(d3.curveMonotoneX);

        g.append('path')
            .attr('d', line(historicalData))
            .attr('fill', 'none')
            .attr('stroke', 'rgba(255,255,255,0.2)')
            .attr('stroke-width', 2)
            .attr('filter', 'url(#glow)'); // Add a subtle glow for the line

        // --- X-AXIS (YEARS) ---
        // Decade labels
        for (let year = 1950; year <= 2030; year += 10) {
            g.append('text')
                .attr('x', xScale(year))
                .attr('y', innerHeight + 25)
                .attr('text-anchor', 'middle')
                .attr('fill', 'var(--color-text-muted)')
                .attr('font-size', '11px')
                .attr('font-family', 'var(--font-family)')
                .text(year);
        }

        // X-axis line
        g.append('line')
            .attr('x1', 0).attr('y1', innerHeight)
            .attr('x2', innerWidth).attr('y2', innerHeight)
            .attr('stroke', 'rgba(255,255,255,0.1)')
            .attr('stroke-width', 1);

        // --- EVENT DOTS ---
        const filteredEvents = props.historyFilter === 'all'
            ? AI_HISTORY
            : AI_HISTORY.filter(e => e.category === props.historyFilter);

        filteredEvents.forEach(event => {
            const t = (event.year - 1950) / (2026 - 1950);
            const capY = 0.02 + 0.15 * Math.pow(t, 1.5); // Match curve calculation

            const eventX = xScale(event.year);
            const eventY = yScale(capY);

            g.append('circle')
                .attr('cx', eventX)
                .attr('cy', eventY)
                .attr('r', 5)
                .attr('fill', CATEGORY_COLORS[event.category])
                .attr('stroke', 'var(--color-bg-primary)')
                .attr('stroke-width', 2)
                .style('cursor', 'pointer')
                .on('mouseover', () => setHoveredEvent(event))
                .on('mouseout', () => setHoveredEvent(null));
        });

        // --- "NOW" MARKER ---
        const nowX = xScale(2025.95);
        const nowY = yScale(0.12); // Based on initial graph 'NOW' position

        g.append('circle')
            .attr('cx', nowX)
            .attr('cy', nowY)
            .attr('r', 8)
            .attr('fill', 'var(--color-accent)')
            .attr('stroke', 'var(--color-bg-primary)')
            .attr('stroke-width', 3)
            .style('filter', 'url(#glow)');

        g.append('text')
            .attr('x', nowX)
            .attr('y', nowY - 20)
            .attr('text-anchor', 'middle')
            .attr('fill', 'var(--color-accent)')
            .attr('font-size', '12px')
            .attr('font-weight', 'bold')
            .attr('font-family', 'var(--font-family)')
            .text('NOW');
        
        // Scroll to the current year for better UX
        if (historyWrapperRef) {
            const nowPosition = xScale(2025.95);
            // Calculate scroll position to center 'NOW' or place it towards the right
            const scrollTarget = nowPosition - (historyWrapperRef.clientWidth / 2) + (margin.left / 2);
            historyWrapperRef.scrollLeft = Math.max(0, scrollTarget);
        }
    }


    return (
        <Show when={props.showHistory}>
            <div class="fixed inset-0 z-[100] bg-[#030305]/95 backdrop-blur-xl flex flex-col p-4 sm:p-6 lg:p-8">
                <div class="flex items-center justify-between pb-4 sm:pb-6 border-b border-white/10 mb-6">
                    <div class="flex items-center gap-3">
                        <span class="text-3xl">⏳</span>
                        <h2 class="text-xl sm:text-2xl font-bold text-white">AI Historical Timeline</h2>
                    </div>
                    <button
                        onClick={props.onClose}
                        class="p-2.5 sm:p-3 bg-white/5 hover:bg-white/10 rounded-full text-white/70 hover:text-white transition-colors text-xl"
                    >
                        ×
                    </button>
                </div>

                {/* Filters */}
                <div class="flex flex-wrap gap-2 mb-6">
                    <button
                        onClick={() => props.onSetHistoryFilter('all')}
                        class={`px-4 py-2 text-sm rounded-full transition-colors ${props.historyFilter === 'all' ? 'bg-white/15 text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}
                    >
                        All Events
                    </button>
                    <For each={Object.keys(LEVER_CATEGORIES)}>
                        {(categoryKey) => (
                            <button
                                onClick={() => props.onSetHistoryFilter(categoryKey)}
                                class={`px-4 py-2 text-sm rounded-full transition-colors ${props.historyFilter === categoryKey ? 'bg-white/15 text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}
                            >
                                {LEVER_CATEGORIES[categoryKey].label}
                            </button>
                        )}
                    </For>
                </div>

                {/* Timeline Visualization */}
                <div ref={historyWrapperRef} class="flex-grow overflow-x-auto overflow-y-hidden relative custom-scrollbar-horizontal pb-8">
                    <svg ref={timelineSvgRef} class="h-full min-w-[2500px]"></svg>
                    
                    {/* Hovered Event Card */}
                    <Show when={hoveredEvent()}>
                        {(event) => (
                            <div 
                                class="absolute top-0 p-4 bg-[#0a0a12]/90 backdrop-blur-md rounded-lg shadow-lg border border-white/10 max-w-sm"
                                style={{
                                    left: `${d3.select(timelineSvgRef).node() ? d3.select(timelineSvgRef).node().parentElement.scrollLeft + d3.select(timelineSvgRef).node().getBoundingClientRect().left + d3.scaleLinear().domain([1950, 2026]).range([50, d3.select(timelineSvgRef).node().scrollWidth - 50])(event().year) + 20 : 0}px`,
                                    transform: `translateY(${d3.scaleLinear().domain([0, 1]).range([d3.select(timelineSvgRef).node().clientHeight - 60, 40])(0.02 + 0.15 * Math.pow((event().year - 1950) / (2026 - 1950), 1.5))}px) translateX(-50%)`
                                }}
                            >
                                <h3 class="text-white text-md font-bold mb-1" style={{ color: CATEGORY_COLORS[event().category] }}>{event().year}: {event().title}</h3>
                                <p class="text-slate-300 text-sm">{event().description}</p>
                                <p class="text-slate-400 text-xs mt-2">Category: {LEVER_CATEGORIES[event().category]?.label || event().category}</p>
                            </div>
                        )}
                    </Show>
                </div>

                {/* Event Cards - Optional, if needed */}
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                    <For each={filteredEvents}>
                        {(event) => (
                            <div class="bg-white/5 p-4 rounded-lg border border-white/10" style={{ 'border-left': `4px solid ${CATEGORY_COLORS[event.category]}` }}>
                                <h3 class="text-white text-lg font-bold" style={{ color: CATEGORY_COLORS[event.category] }}>{event.year}: {event.title}</h3>
                                <p class="text-slate-300 text-sm mt-1">{event.description}</p>
                                <p class="text-slate-400 text-xs mt-2">Category: {LEVER_CATEGORIES[event.category]?.label || event.category}</p>
                            </div>
                        )}
                    </For>
                </div>
            </div>
        </Show>
    );
}
