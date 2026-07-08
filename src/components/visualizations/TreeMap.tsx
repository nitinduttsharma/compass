// src/components/visualizations/TreeMap.tsx
// Hierarchical treemap showing evidence distribution

import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { useTheme } from '../../context/ThemeContext';
import { getCategoryColor, getThemeColors, getScoreColor } from '../../utils/d3-helpers';

interface TreeNode {
  name: string;
  value?: number;
  children?: TreeNode[];
  category?: string;
  person?: string;
}

interface TreeMapProps {
  data: TreeNode;
  width?: number;
  height?: number;
  onNodeClick?: (node: any) => void;
}

const TreeMap = ({ 
  data, 
  width = 800, 
  height = 500,
  onNodeClick 
}: TreeMapProps) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const { isDark } = useTheme();
  const [currentDepth, setCurrentDepth] = useState(0);
  const [breadcrumb, setBreadcrumb] = useState<string[]>(['All']);

  useEffect(() => {
    if (!svgRef.current) return;

    d3.select(svgRef.current).selectAll('*').remove();

    const themeColors = getThemeColors(isDark);
    const svg = d3.select(svgRef.current);

    // Create hierarchy
    const root = d3.hierarchy(data)
      .sum(d => d.value || 0)
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    // Create treemap layout
    const treemap = d3.treemap<TreeNode>()
      .size([width, height])
      .padding(2)
      .round(true);

    treemap(root as any);

    // Get current level nodes
    let currentNodes = root.descendants().filter(d => d.depth === currentDepth);
    if (currentDepth === 0) {
      currentNodes = root.children || [root];
    }

    // Create cells
    const cell = svg.selectAll('g')
      .data(currentNodes)
      .join('g')
      .attr('transform', (d: any) => `translate(${d.x0},${d.y0})`);

    // Add rectangles
    cell.append('rect')
      .attr('width', (d: any) => d.x1 - d.x0)
      .attr('height', (d: any) => d.y1 - d.y0)
      .attr('fill', (d: any) => {
        if (d.data.category) return getCategoryColor(d.data.category);
        if (d.data.person) return getScoreColor(50); // Default color for person
        return themeColors.border;
      })
      .attr('fill-opacity', 0.7)
      .attr('stroke', themeColors.background)
      .attr('stroke-width', 2)
      .attr('rx', 4)
      .attr('cursor', (d: any) => d.children ? 'pointer' : 'default')
      .on('mouseenter', function(event, d: any) {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('fill-opacity', 0.9)
          .attr('transform', 'scale(1.02)');

        // Show tooltip
        if (svgRef.current?.parentElement) {
          const tooltip = d3.select(svgRef.current.parentElement)
          .append('div')
          .attr('class', 'treemap-tooltip')
          .style('position', 'absolute')
          .style('background', isDark ? '#1e293b' : '#ffffff')
          .style('border', `1px solid ${isDark ? '#475569' : '#cbd5e1'}`)
          .style('border-radius', '8px')
          .style('padding', '12px')
          .style('pointer-events', 'none')
          .style('z-index', '1000')
          .html(`
            <div style="color: ${themeColors.text}">
              <strong>${d.data.name}</strong><br/>
              <span style="font-size: 14px; color: ${themeColors.textSecondary}">
                ${d.value || 0} items
              </span>
            </div>
          `)
          .style('left', `${event.pageX + 10}px`)
          .style('top', `${event.pageY - 10}px`);
        }
      })
      .on('mouseleave', function() {
        d3.select(this)
          .transition()
          .duration(200)
          .attr('fill-opacity', 0.7)
          .attr('transform', 'scale(1)');

        d3.selectAll('.treemap-tooltip').remove();
      })
      .on('click', function(event, d: any) {
        event.stopPropagation();
        
        if (d.children) {
          // Drill down
          setCurrentDepth(d.depth);
          setBreadcrumb(prev => [...prev, d.data.name]);
        }
        
        if (onNodeClick) onNodeClick(d.data);
      });

    // Add labels
    cell.append('text')
      .selectAll('tspan')
      .data((d: any) => {
        const name = d.data.name;
        const value = d.value || 0;
        const rectWidth = d.x1 - d.x0;
        
        // Only show label if rectangle is big enough
        if (rectWidth < 60) return [];
        
        return [name, `${value}`];
      })
      .join('tspan')
      .attr('x', 4)
      .attr('y', (d, i) => 16 + i * 14)
      .attr('fill', themeColors.text)
      .attr('font-size', (d, i) => i === 0 ? 12 : 10)
      .attr('font-weight', (d, i) => i === 0 ? 600 : 400)
      .text(d => d);

    // Cleanup
    return () => {
      d3.selectAll('.treemap-tooltip').remove();
    };
  }, [data, width, height, isDark, currentDepth, onNodeClick]);

  const handleBreadcrumbClick = (index: number) => {
    setCurrentDepth(index);
    setBreadcrumb(prev => prev.slice(0, index + 1));
  };

  return (
    <div className="space-y-4">
      {/* Breadcrumb Navigation */}
      {breadcrumb.length > 1 && (
        <div className="flex items-center gap-2 text-sm">
          {breadcrumb.map((crumb, index) => (
            <div key={index} className="flex items-center gap-2">
              <button
                onClick={() => handleBreadcrumbClick(index)}
                className={`font-medium transition-colors ${
                  index === breadcrumb.length - 1
                    ? isDark ? 'text-blue-400' : 'text-blue-600'
                    : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {crumb}
              </button>
              {index < breadcrumb.length - 1 && (
                <span className={isDark ? 'text-slate-600' : 'text-slate-400'}>→</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Instructions */}
      <div className={`text-xs text-center ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
        💡 Click rectangles to drill down • Hover for details • Larger = more evidence
      </div>

      {/* TreeMap SVG */}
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

export default TreeMap;
