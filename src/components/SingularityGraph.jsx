import { onMount, onCleanup, createEffect } from 'solid-js';
import * as d3 from 'd3';
import { KARDASHEV_SCALE } from '../data/content';
import { formatYear } from '../utils/timelineCalculator';
import { throttle } from '../utils/helpers';

export default function SingularityGraph(props) {
  let svgRef;
  let graphInitialized = false;

  // Re-run update when data changes
  createEffect(() => {
    if (graphInitialized && props.trajectory && props.milestones) {
      updateGraph(props.timeline);
    }
  });

  onMount(() => {
    initGraph();
    window.addEventListener('resize', throttle(handleResize, 150));
  });

  onCleanup(() => {
    window.removeEventListener('resize', throttle(handleResize, 150));
  });

  const handleResize = () => {
    if (svgRef) initGraph();
  };

  // Calculate singularity year (shortly after ASI)
  function getSingularityYear(asiYear) {
    return asiYear + 3;
  }

  function initGraph() {
    if (!svgRef) return;

    const container = svgRef.parentElement;
    const width = container.clientWidth;
    const height = container.clientHeight;

    const margin = { top: 30, right: 20, bottom: 35, left: 50 };

    const innerWidth = Math.max(100, width - margin.left - margin.right);
    const innerHeight = Math.max(100, height - margin.top - margin.bottom);

    d3.select(svgRef).selectAll('*').remove();

    const svg = d3.select(svgRef)
      .attr('width', width)
      .attr('height', height);

    const defs = svg.append('defs');

    // Gradient for trajectory
    const trajGradient = defs.append('linearGradient')
      .attr('id', 'trajGradient')
      .attr('gradientUnits', 'userSpaceOnUse');

    trajGradient.append('stop').attr('offset', '0%').attr('stop-color', '#22c55e');
    trajGradient.append('stop').attr('offset', '30%').attr('stop-color', '#00f0ff');
    trajGradient.append('stop').attr('offset', '60%').attr('stop-color', '#8b5cf6');
    trajGradient.append('stop').attr('offset', '100%').attr('stop-color', '#ec4899');

    // Glow filter
    const filter = defs.append('filter')
      .attr('id', 'glow')
      .attr('x', '-50%').attr('y', '-50%')
      .attr('width', '200%').attr('height', '200%');
    filter.append('feGaussianBlur').attr('stdDeviation', '4').attr('result', 'blur');
    filter.append('feMerge').selectAll('feMergeNode')
      .data(['blur', 'SourceGraphic'])
      .enter().append('feMergeNode').attr('in', d => d);

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Store dimensions for updates
    svg.node().__graphData = { g, innerWidth, innerHeight, margin, width, height }; // Added width/height for layout checks
    graphInitialized = true;

    if (props.timeline) {
        updateGraph(props.timeline);
    }
  }

  function updateGraph(tl) {
    if (!svgRef || !svgRef.__graphData || !props.trajectory || !props.milestones) return;

    const { g, innerWidth, innerHeight } = d3.select(svgRef).node().__graphData;
    const currentTrajectory = props.trajectory;
    const currentMilestones = props.milestones;

    const singularityYear = getSingularityYear(tl.asiYear);
    const nowYear = 2025.95;
    
    const allKeyYears = [nowYear, tl.agiYear, tl.asiYear, singularityYear];
    const earliestYear = Math.min(...allKeyYears);
    const latestYear = Math.max(...allKeyYears);
    
    const yearPadding = Math.max(3, (latestYear - earliestYear) * 0.1);
    const xMin = Math.floor(earliestYear - yearPadding);
    const xMax = Math.ceil(latestYear + yearPadding);

    const yValues = currentTrajectory.map(d => d.y);
    const yMin = 0;
    const yMax = Math.min(1.1, Math.max(...yValues) + 0.1); 

    const xScale = d3.scaleLinear()
      .domain([xMin, xMax])
      .range([0, innerWidth]);

    const yScale = d3.scaleLinear()
      .domain([yMin, yMax])
      .range([innerHeight, 0]);

    // Clear everything except defs
    g.selectAll('*').remove();

    // --- GRID & ZONES ---

    // Kardashev zones (background)
    KARDASHEV_SCALE.forEach((zone) => {
      if (zone.yRange[0] > yMax) return; 

      const displayedY1 = Math.max(zone.yRange[0], yMin);
      const displayedY2 = Math.min(zone.yRange[1], yMax);

      if (displayedY1 >= displayedY2) return;

      const y1 = yScale(displayedY2);
      const y2 = yScale(displayedY1);
      const h = Math.max(0, y2 - y1);

      if (h <= 0) return;

      // Zone Background
      g.append('rect')
        .attr('x', 0)
        .attr('y', y1)
        .attr('width', innerWidth)
        .attr('height', h)
        .attr('fill', zone.color)
        .attr('opacity', 0.03);

      // Zone Label (Right aligned or integrated)
      g.append('text')
        .attr('x', innerWidth - 10)
        .attr('y', y1 + 20)
        .attr('text-anchor', 'end')
        .attr('fill', zone.color)
        .attr('opacity', 0.5)
        .attr('font-size', '10px')
        .attr('font-weight', 'bold')
        .attr('font-family', 'var(--font-family)')
        .text(zone.name);
    });

    const gridGroup = g.append('g').attr('class', 'grid');

    const yearRange = xMax - xMin;
    const xGridInterval = yearRange <= 20 ? 2 : yearRange <= 40 ? 5 : 10;

    for (let year = Math.ceil(xMin / xGridInterval) * xGridInterval; year <= xMax; year += xGridInterval) {
      gridGroup.append('line')
        .attr('x1', xScale(year)).attr('y1', 0)
        .attr('x2', xScale(year)).attr('y2', innerHeight)
        .attr('stroke', 'rgba(255,255,255,0.03)')
        .attr('stroke-width', 1);
    }

    const yTicks = yScale.ticks(5);
    yTicks.forEach(tick => {
         gridGroup.append('line')
        .attr('x1', 0).attr('y1', yScale(tick))
        .attr('x2', innerWidth).attr('y2', yScale(tick))
        .attr('stroke', 'rgba(255,255,255,0.03)')
        .attr('stroke-width', 1);
    });


    const xAxisGroup = g.append('g')
      .attr('transform', `translate(0,${innerHeight})`);

    const xLabelInterval = yearRange <= 20 ? 2 : yearRange <= 40 ? 5 : 10;
    for (let year = Math.ceil(xMin / xLabelInterval) * xLabelInterval; year <= xMax; year += xLabelInterval) {
      xAxisGroup.append('text')
        .attr('x', xScale(year))
        .attr('y', 20)
        .attr('text-anchor', 'middle')
        .attr('fill', 'var(--color-text-muted)')
        .attr('font-size', '11px')
        .attr('font-family', 'var(--font-family)')
        .text(year);
    }

    // --- CURVES ---

    const line = d3.line()
      .x(d => xScale(d.x))
      .y(d => yScale(d.y))
      .curve(d3.curveCatmullRom.alpha(0.5));

    const area = d3.area()
      .x(d => xScale(d.x))
      .y0(innerHeight)
      .y1(d => yScale(d.y))
      .curve(d3.curveCatmullRom.alpha(0.5));

    // Gradient Area
    g.append('path')
      .attr('d', area(currentTrajectory))
      .attr('fill', 'url(#trajGradient)')
      .attr('opacity', 0.1);

    // Glow Line
    g.append('path')
      .attr('d', line(currentTrajectory))
      .attr('fill', 'none')
      .attr('stroke', '#00f0ff')
      .attr('stroke-width', 10)
      .attr('opacity', 0.1)
      .style('filter', 'blur(8px)');

    // Main Line
    g.append('path')
      .attr('d', line(currentTrajectory))
      .attr('fill', 'none')
      .attr('stroke', 'url(#trajGradient)')
      .attr('stroke-width', 3)
      .attr('stroke-linecap', 'round');

    // --- MARKERS ---

    // NOW Marker
    const nowX = xScale(2025.95);
    const nowY = yScale(0.12);

    g.append('circle')
      .attr('cx', nowX)
      .attr('cy', nowY)
      .attr('r', 6)
      .attr('fill', 'var(--color-accent)')
      .style('filter', 'url(#glow)');

    g.append('text')
      .attr('x', nowX)
      .attr('y', nowY + 25)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--color-accent)')
      .attr('font-size', '12px')
      .attr('font-weight', 'bold')
      .attr('font-family', 'var(--font-family)')
      .text('NOW');


    // Milestones
    const allMilestones = [...currentMilestones, { year: singularityYear, label: 'Singularity', color: '#ec4899', isSingularity: true }];

    // Helper to find Y on curve
    function getYAtYear(year) {
      let closest = currentTrajectory[0];
      let minDiff = Infinity;
      for (const pt of currentTrajectory) {
        const diff = Math.abs(pt.x - year);
        if (diff < minDiff) {
          minDiff = diff;
          closest = pt;
        }
      }
      return closest.y;
    }

    allMilestones.forEach((m) => {
      if (m.year < xMin || m.year > xMax) return;

      const mx = xScale(m.year);
      const curveY = getYAtYear(m.year);
      const my = yScale(curveY);

      const mg = g.append('g')
        .attr('transform', `translate(${mx},0)`);

      // Drop line
      mg.append('line')
        .attr('x1', 0).attr('y1', my)
        .attr('x2', 0).attr('y2', innerHeight)
        .attr('stroke', m.color)
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '3,3')
        .attr('opacity', 0.4);

      // Dot
      mg.append('circle')
        .attr('cy', my)
        .attr('r', m.isSingularity ? 8 : 6)
        .attr('fill', m.color)
        .style('filter', 'url(#glow)');

      // Label Group (interactive hover potential)
      const labelY = my - 20;
      
      mg.append('text')
        .attr('x', 0)
        .attr('y', labelY - 15)
        .attr('text-anchor', 'middle')
        .attr('fill', m.color)
        .attr('font-size', m.isSingularity ? '14px' : '12px')
        .attr('font-weight', 'bold')
        .attr('font-family', 'var(--font-family)')
        .text(m.label);

      mg.append('text')
        .attr('x', 0)
        .attr('y', labelY)
        .attr('text-anchor', 'middle')
        .attr('fill', m.color)
        .attr('font-size', m.isSingularity ? '14px' : '12px')
        .attr('font-family', 'var(--font-family)')
        .text(formatYear(m.year));
    });
  }

  return (
    <div class="graph-container">
      <svg ref={svgRef}></svg>
    </div>
  );
}