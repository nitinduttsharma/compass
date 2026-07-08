// src/components/visualizations/InteractiveTimeline.tsx
// COMPLETE with universal vibrant mode + color constants

import { useEffect, useRef, useState } from 'react';
import { categoryColors } from '../../constants/colors';
import * as d3 from 'd3';
import { useTheme } from '../../context/ThemeContext';
import { getCategoryColor, getPriorityColor, getThemeColors } from '../../utils/d3-helpers';
import { getVibrantColor, getVibrantOpacity } from '../../utils/d3-helpers';
import { backgroundColors, borderColors } from '../../constants/colors';

interface TimelineEvent {
  id: string;
  date: Date;
  title: string;
  description: string;
  category: string;
  priority: string;
  person: string;
}

interface InteractiveTimelineProps {
  events: TimelineEvent[];
  width?: number;
  height?: number;
  onEventClick?: (event: TimelineEvent) => void;
}

const InteractiveTimeline = ({ 
  events, 
  width = 900, 
  height = 400,
  onEventClick 
}: InteractiveTimelineProps) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const { isDark, isVibrantMode } = useTheme();
  const [zoomLevel, setZoomLevel] = useState<'day' | 'week' | 'month' | 'quarter'>('month');

  useEffect(() => {
    if (!svgRef.current || events.length === 0) return;

    d3.select(svgRef.current).selectAll('*').remove();

    const themeColors = getThemeColors(isDark);
    const svg = d3.select(svgRef.current);
    
    const margin = { top: 40, right: 30, bottom: 60, left: 30 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const container = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const sortedEvents = [...events].sort((a, b) => a.date.getTime() - b.date.getTime());
    
    const minDate = d3.min(sortedEvents, d => d.date) || new Date();
    const maxDate = d3.max(sortedEvents, d => d.date) || new Date();

    const xScale = d3.scaleTime()
      .domain([minDate, maxDate])
      .range([0, innerWidth]);

    let xAxis;
    if (zoomLevel === 'day') {
      xAxis = d3.axisBottom(xScale).ticks(d3.timeDay.every(1));
    } else if (zoomLevel === 'week') {
      xAxis = d3.axisBottom(xScale).ticks(d3.timeWeek.every(1));
    } else if (zoomLevel === 'month') {
      xAxis = d3.axisBottom(xScale).ticks(d3.timeMonth.every(1));
    } else {
      xAxis = d3.axisBottom(xScale).ticks(d3.timeMonth.every(3));
    }

    container.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis)
      .selectAll('text')
      .attr('fill', themeColors.textSecondary)
      .style('font-size', '12px');

    container.selectAll('.domain, .tick line')
      .attr('stroke', themeColors.gridLine);

    container.append('g')
      .attr('class', 'grid')
      .selectAll('line')
      .data(xScale.ticks(10))
      .join('line')
      .attr('x1', d => xScale(d))
      .attr('x2', d => xScale(d))
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .attr('stroke', themeColors.gridLine)
      .attr('stroke-dasharray', '2,2')
      .attr('stroke-opacity', 0.5);

    // Dots with vibrant
    const vibrantOpacity = getVibrantOpacity(isVibrantMode, 0.8);
    
    const dots = container.append('g')
      .selectAll('circle')
      .data(sortedEvents)
      .join('circle')
      .attr('cx', d => xScale(d.date))
      .attr('cy', innerHeight / 2)
      .attr('r', d => d.priority === 'high' ? 8 : d.priority === 'medium' ? 6 : 4)
      .attr('fill', d => getVibrantColor(getCategoryColor(d.category), isVibrantMode))
      .attr('stroke', themeColors.background)
      .attr('stroke-width', 2)
      .attr('opacity', vibrantOpacity)
      .attr('cursor', 'pointer');
    
    // Apply drop-shadow only if vibrant mode is enabled
    if (isVibrantMode) {
      dots.style('filter', (d: any) => `drop-shadow(0 0 6px ${getVibrantColor(getCategoryColor(d.category), true)})`);
    }
    
    dots.on('mouseenter', function(event, d) {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('r', (d.priority === 'high' ? 8 : d.priority === 'medium' ? 6 : 4) * 1.5)
          .attr('opacity', 1);

        // Tooltip with color constants
        if (svgRef.current?.parentElement) {
          const tooltipBg = isDark ? backgroundColors.dark.cardElevated : backgroundColors.light.cardElevated;
          const tooltipBorder = isDark ? borderColors.dark.default : borderColors.light.default;
          const catColor = getVibrantColor(getCategoryColor(d.category), isVibrantMode);
          const priColor = getVibrantColor(getPriorityColor(d.priority), isVibrantMode);
          
          const tooltip = d3.select(svgRef.current.parentElement)
          .append('div')
          .attr('class', 'timeline-tooltip')
          .style('position', 'absolute')
          .style('background', tooltipBg)
          .style('border', `1px solid ${tooltipBorder}`)
          .style('border-radius', '8px')
          .style('padding', '12px')
          .style('pointer-events', 'none')
          .style('z-index', '1000')
          .style('max-width', '300px')
          .style('backdrop-filter', 'blur(12px)')
          .style('-webkit-backdrop-filter', 'blur(12px)')
          .style('box-shadow', isVibrantMode ? `0 0 20px ${catColor}60` : '0 4px 12px rgba(0,0,0,0.2)')
          .html(`
            <div style="color: ${themeColors.text}">
              <div style="font-weight: 600; margin-bottom: 4px;">${d.title}</div>
              <div style="font-size: 12px; color: ${themeColors.textSecondary}; margin-bottom: 8px;">
                ${d.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
              <div style="font-size: 12px; margin-bottom: 4px;">
                <span style="background: ${catColor}; color: white; padding: 2px 6px; border-radius: 4px; font-weight: 600;">
                  ${d.category}
                </span>
                <span style="background: ${priColor}; color: white; padding: 2px 6px; border-radius: 4px; margin-left: 4px; font-weight: 600;">
                  ${d.priority}
                </span>
              </div>
              <div style="font-size: 12px; color: ${themeColors.textSecondary};">
                @ ${d.person}
              </div>
            </div>
          `)
          .style('left', `${event.pageX + 10}px`)
          .style('top', `${event.pageY - 10}px`);
        }
      })
      .on('mouseleave', function(event, d) {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('r', d.priority === 'high' ? 8 : d.priority === 'medium' ? 6 : 4)
          .attr('opacity', vibrantOpacity);

        d3.selectAll('.timeline-tooltip').remove();
      })
      .on('click', function(event, d) {
        event.stopPropagation();
        if (onEventClick) onEventClick(d);
      });

    // Current date indicator with vibrant
    const today = new Date();
    if (today >= minDate && today <= maxDate) {
      const todayColor = getVibrantColor(categoryColors.technical, isVibrantMode);
      
      container.append('line')
        .attr('x1', xScale(today))
        .attr('x2', xScale(today))
        .attr('y1', 0)
        .attr('y2', innerHeight)
        .attr('stroke', todayColor)
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '4,4')
        .attr('opacity', 0.6);

      container.append('text')
        .attr('x', xScale(today))
        .attr('y', -10)
        .attr('text-anchor', 'middle')
        .attr('font-size', 10)
        .attr('font-weight', 600)
        .attr('fill', todayColor)
        .style('filter', isVibrantMode ? `drop-shadow(0 0 3px ${todayColor})` : 'none')
        .text('TODAY');
    }

    // Mini-map with theme colors
    const miniMapHeight = 40;
    const miniMap = svg.append('g')
      .attr('transform', `translate(${margin.left},${height - miniMapHeight - 10})`);

    const miniMapScale = d3.scaleTime()
      .domain([minDate, maxDate])
      .range([0, innerWidth]);

    const miniMapBg = isDark ? backgroundColors.dark.surface : backgroundColors.light.surface;
    const miniMapBorder = isDark ? borderColors.dark.default : borderColors.light.default;

    miniMap.append('rect')
      .attr('width', innerWidth)
      .attr('height', miniMapHeight)
      .attr('fill', miniMapBg)
      .attr('stroke', miniMapBorder)
      .attr('rx', 4);

    miniMap.selectAll('circle')
      .data(sortedEvents)
      .join('circle')
      .attr('cx', d => miniMapScale(d.date))
      .attr('cy', miniMapHeight / 2)
      .attr('r', 2)
      .attr('fill', d => getVibrantColor(getCategoryColor(d.category), isVibrantMode))
      .attr('opacity', 0.6);

    return () => {
      d3.selectAll('.timeline-tooltip').remove();
    };
  }, [events, width, height, isDark, zoomLevel, onEventClick, isVibrantMode]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
          Zoom:
        </span>
        {(['day', 'week', 'month', 'quarter'] as const).map(level => (
          <button
            key={level}
            onClick={() => setZoomLevel(level)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              zoomLevel === level
                ? 'bg-blue-500 text-white shadow-lg'
                : isDark
                ? 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {level.charAt(0).toUpperCase() + level.slice(1)}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-4 flex-wrap text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500"></div>
          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Technical</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Coaching</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-orange-500"></div>
          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Strategic</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Delivery</span>
        </div>
        <span className={isDark ? 'text-slate-500' : 'text-slate-500'}>
          • Dot size = Priority
        </span>
      </div>

      <div className={`rounded-lg border ${
        isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'
      }`}>
        <svg
          ref={svgRef}
          width={width}
          height={height}
          style={{ display: 'block' }}
        />
      </div>

      <div className={`text-xs text-center ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
        Showing {events.length} evidence items chronologically
      </div>
    </div>
  );
};

export default InteractiveTimeline;
