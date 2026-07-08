// src/components/visualizations/SankeyDiagram.tsx
// COMPLETE with universal vibrant mode + color constants

import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { sankey, sankeyLinkHorizontal } from 'd3-sankey';
import { useTheme } from '../../context/ThemeContext';
import { getCategoryColor, getPriorityColor, getThemeColors } from '../../utils/d3-helpers';
import { getVibrantColor, getVibrantOpacity } from '../../utils/d3-helpers';

interface Evidence {
  person: string;
  category: string;
  priority: string;
}

interface SankeyDiagramProps {
  data: Evidence[];
  width?: number;
  height?: number;
}

const SankeyDiagram = ({ 
  data, 
  width = 800, 
  height = 500 
}: SankeyDiagramProps) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const { isDark, isVibrantMode } = useTheme();

  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    d3.select(svgRef.current).selectAll('*').remove();

    const themeColors = getThemeColors(isDark);

    // Build Sankey data structure
    const nodes: any[] = [];
    const links: any[] = [];
    const nodeMap = new Map<string, number>();

    let nodeIndex = 0;

    const people = [...new Set(data.map(d => d.person))];
    people.forEach(person => {
      nodes.push({ id: nodeIndex, name: person, layer: 'person' });
      nodeMap.set(`person-${person}`, nodeIndex++);
    });

    const categories = [...new Set(data.map(d => d.category))];
    categories.forEach(category => {
      nodes.push({ id: nodeIndex, name: category, layer: 'category' });
      nodeMap.set(`category-${category}`, nodeIndex++);
    });

    const priorities = [...new Set(data.map(d => d.priority))];
    priorities.forEach(priority => {
      nodes.push({ id: nodeIndex, name: priority, layer: 'priority' });
      nodeMap.set(`priority-${priority}`, nodeIndex++);
    });

    const flowCounts = new Map<string, number>();

    data.forEach(item => {
      const key = `${item.person}→${item.category}`;
      flowCounts.set(key, (flowCounts.get(key) || 0) + 1);
    });

    flowCounts.forEach((count, key) => {
      const [person, category] = key.split('→');
      const sourceIdx = nodeMap.get(`person-${person}`);
      const targetIdx = nodeMap.get(`category-${category}`);
      
      if (sourceIdx !== undefined && targetIdx !== undefined) {
        links.push({ source: sourceIdx, target: targetIdx, value: count });
      }
    });

    flowCounts.clear();
    data.forEach(item => {
      const key = `${item.category}→${item.priority}`;
      flowCounts.set(key, (flowCounts.get(key) || 0) + 1);
    });

    flowCounts.forEach((count, key) => {
      const [category, priority] = key.split('→');
      const sourceIdx = nodeMap.get(`category-${category}`);
      const targetIdx = nodeMap.get(`priority-${priority}`);
      
      if (sourceIdx !== undefined && targetIdx !== undefined) {
        links.push({ source: sourceIdx, target: targetIdx, value: count });
      }
    });

    const sankeyGenerator = sankey<any, any>()
      .nodeId((d: any) => d.id)
      .nodeWidth(15)
      .nodePadding(10)
      .extent([[50, 10], [width - 50, height - 10]]);

    const graph = sankeyGenerator({
      nodes: nodes.map(d => ({ ...d })),
      links: links.map(d => ({ ...d }))
    });

    const svg = d3.select(svgRef.current);
    const vibrantOpacity = getVibrantOpacity(isVibrantMode, 0.4);

    // Draw links with vibrant
    svg.append('g')
      .selectAll('path')
      .data(graph.links)
      .join('path')
      .attr('d', sankeyLinkHorizontal())
      .attr('stroke', (d: any) => {
        const sourceNode = graph.nodes[d.source.id];
        let baseColor = themeColors.border;
        if (sourceNode.layer === 'category') baseColor = getCategoryColor(sourceNode.name);
        if (sourceNode.layer === 'priority') baseColor = getPriorityColor(sourceNode.name);
        return getVibrantColor(baseColor, isVibrantMode);
      })
      .attr('stroke-width', (d: any) => Math.max(1, d.width || 0))
      .attr('stroke-opacity', vibrantOpacity)
      .attr('fill', 'none')
      .on('mouseenter', function(event, d: any) {
        d3.select(this)
          .attr('stroke-opacity', isVibrantMode ? 0.9 : 0.8)
          .attr('stroke-width', (d.width || 0) + 2);
      })
      .on('mouseleave', function() {
        d3.select(this)
          .attr('stroke-opacity', vibrantOpacity)
          .attr('stroke-width', (d: any) => Math.max(1, d.width || 0));
      })
      .append('title')
      .text((d: any) => {
        const source = graph.nodes[d.source.id];
        const target = graph.nodes[d.target.id];
        return `${source.name} → ${target.name}: ${d.value} items`;
      });

    // Draw nodes with vibrant
    svg.append('g')
      .selectAll('rect')
      .data(graph.nodes)
      .join('rect')
      .attr('x', (d: any) => d.x0)
      .attr('y', (d: any) => d.y0)
      .attr('height', (d: any) => d.y1 - d.y0)
      .attr('width', (d: any) => d.x1 - d.x0)
      .attr('fill', (d: any) => {
        let baseColor = themeColors.border;
        if (d.layer === 'category') baseColor = getCategoryColor(d.name);
        if (d.layer === 'priority') baseColor = getPriorityColor(d.name);
        return getVibrantColor(baseColor, isVibrantMode);
      })
      .attr('opacity', 0.8)
      .style('filter', (d: any) => {
        if (!isVibrantMode) return 'none';
        let baseColor = themeColors.border;
        if (d.layer === 'category') baseColor = getCategoryColor(d.name);
        if (d.layer === 'priority') baseColor = getPriorityColor(d.name);
        return `drop-shadow(0 0 6px ${getVibrantColor(baseColor, true)})`;
      })
      .on('mouseenter', function() {
        d3.select(this).attr('opacity', 1);
      })
      .on('mouseleave', function() {
        d3.select(this).attr('opacity', 0.8);
      })
      .append('title')
      .text((d: any) => `${d.name}: ${d.value || 0} items`);

    // Add labels with vibrant glow
    svg.append('g')
      .selectAll('text')
      .data(graph.nodes)
      .join('text')
      .attr('x', (d: any) => d.x0 < width / 2 ? d.x1 + 6 : d.x0 - 6)
      .attr('y', (d: any) => (d.y1 + d.y0) / 2)
      .attr('dy', '0.35em')
      .attr('text-anchor', (d: any) => d.x0 < width / 2 ? 'start' : 'end')
      .attr('font-size', 12)
      .attr('font-weight', 600)
      .attr('fill', themeColors.text)
      .style('filter', isVibrantMode ? `drop-shadow(0 0 3px ${themeColors.text}40)` : 'none')
      .text((d: any) => d.name);

  }, [data, width, height, isDark, isVibrantMode]);

  return (
    <div className="space-y-4">
      <div className={`text-xs text-center ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
        💡 Hover over flows to see details • Flow width = evidence count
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
    </div>
  );
};

export default SankeyDiagram;
