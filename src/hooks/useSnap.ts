// src/hooks/useSnap.ts
import { useMemo } from 'react';

interface Position {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

interface Panel {
  id: string;
  position: Position;
  size: Size;
}

interface SnapResult {
  position: Position;
  snapLines: SnapLine[];
}

interface SnapLine {
  type: 'vertical' | 'horizontal';
  position: number;
  color: 'red' | 'blue';
  start: number;
  end: number;
}

interface UseSnapOptions {
  threshold?: number;
  enabled?: boolean;
}

export function useSnap(
  currentPanel: Panel,
  allPanels: Panel[],
  options: UseSnapOptions = {}
) {
  const { threshold = 20, enabled = true } = options;

  const snapToEdges = (position: Position, size: Size): SnapResult => {
    if (!enabled) return { position, snapLines: [] };

    const snapLines: SnapLine[] = [];
    let snappedX = position.x;
    let snappedY = position.y;

    // Viewport edges
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Snap to left edge
    if (Math.abs(position.x) < threshold) {
      snappedX = 0;
      snapLines.push({
        type: 'vertical',
        position: 0,
        color: 'red',
        start: 0,
        end: viewportHeight
      });
    }

    // Snap to right edge
    if (Math.abs(position.x + size.width - viewportWidth) < threshold) {
      snappedX = viewportWidth - size.width;
      snapLines.push({
        type: 'vertical',
        position: viewportWidth,
        color: 'red',
        start: 0,
        end: viewportHeight
      });
    }

    // Snap to top edge
    if (Math.abs(position.y) < threshold) {
      snappedY = 0;
      snapLines.push({
        type: 'horizontal',
        position: 0,
        color: 'red',
        start: 0,
        end: viewportWidth
      });
    }

    // Snap to bottom edge
    if (Math.abs(position.y + size.height - viewportHeight) < threshold) {
      snappedY = viewportHeight - size.height;
      snapLines.push({
        type: 'horizontal',
        position: viewportHeight,
        color: 'red',
        start: 0,
        end: viewportWidth
      });
    }

    return {
      position: { x: snappedX, y: snappedY },
      snapLines
    };
  };

  const snapToPanels = (position: Position, size: Size): SnapResult => {
    if (!enabled) return { position, snapLines: [] };

    const snapLines: SnapLine[] = [];
    let snappedX = position.x;
    let snappedY = position.y;

    // Filter out current panel
    const otherPanels = allPanels.filter(p => p.id !== currentPanel.id);

    for (const otherPanel of otherPanels) {
      const other = otherPanel.position;
      const otherSize = otherPanel.size;

      // Calculate edges
      const currentLeft = position.x;
      const currentRight = position.x + size.width;
      const currentTop = position.y;
      const currentBottom = position.y + size.height;
      const currentCenterX = position.x + size.width / 2;
      const currentCenterY = position.y + size.height / 2;

      const otherLeft = other.x;
      const otherRight = other.x + otherSize.width;
      const otherTop = other.y;
      const otherBottom = other.y + otherSize.height;
      const otherCenterX = other.x + otherSize.width / 2;
      const otherCenterY = other.y + otherSize.height / 2;

      // Snap left edge to other panel's right edge
      if (Math.abs(currentLeft - otherRight) < threshold) {
        snappedX = otherRight;
        snapLines.push({
          type: 'vertical',
          position: otherRight,
          color: 'blue',
          start: Math.min(currentTop, otherTop),
          end: Math.max(currentBottom, otherBottom)
        });
      }

      // Snap right edge to other panel's left edge
      if (Math.abs(currentRight - otherLeft) < threshold) {
        snappedX = otherLeft - size.width;
        snapLines.push({
          type: 'vertical',
          position: otherLeft,
          color: 'blue',
          start: Math.min(currentTop, otherTop),
          end: Math.max(currentBottom, otherBottom)
        });
      }

      // Snap left edges together
      if (Math.abs(currentLeft - otherLeft) < threshold) {
        snappedX = otherLeft;
        snapLines.push({
          type: 'vertical',
          position: otherLeft,
          color: 'blue',
          start: Math.min(currentTop, otherTop),
          end: Math.max(currentBottom, otherBottom)
        });
      }

      // Snap right edges together
      if (Math.abs(currentRight - otherRight) < threshold) {
        snappedX = otherRight - size.width;
        snapLines.push({
          type: 'vertical',
          position: otherRight,
          color: 'blue',
          start: Math.min(currentTop, otherTop),
          end: Math.max(currentBottom, otherBottom)
        });
      }

      // Snap center X together
      if (Math.abs(currentCenterX - otherCenterX) < threshold) {
        snappedX = otherCenterX - size.width / 2;
        snapLines.push({
          type: 'vertical',
          position: otherCenterX,
          color: 'blue',
          start: Math.min(currentTop, otherTop),
          end: Math.max(currentBottom, otherBottom)
        });
      }

      // Snap top edge to other panel's bottom edge
      if (Math.abs(currentTop - otherBottom) < threshold) {
        snappedY = otherBottom;
        snapLines.push({
          type: 'horizontal',
          position: otherBottom,
          color: 'blue',
          start: Math.min(currentLeft, otherLeft),
          end: Math.max(currentRight, otherRight)
        });
      }

      // Snap bottom edge to other panel's top edge
      if (Math.abs(currentBottom - otherTop) < threshold) {
        snappedY = otherTop - size.height;
        snapLines.push({
          type: 'horizontal',
          position: otherTop,
          color: 'blue',
          start: Math.min(currentLeft, otherLeft),
          end: Math.max(currentRight, otherRight)
        });
      }

      // Snap top edges together
      if (Math.abs(currentTop - otherTop) < threshold) {
        snappedY = otherTop;
        snapLines.push({
          type: 'horizontal',
          position: otherTop,
          color: 'blue',
          start: Math.min(currentLeft, otherLeft),
          end: Math.max(currentRight, otherRight)
        });
      }

      // Snap bottom edges together
      if (Math.abs(currentBottom - otherBottom) < threshold) {
        snappedY = otherBottom - size.height;
        snapLines.push({
          type: 'horizontal',
          position: otherBottom,
          color: 'blue',
          start: Math.min(currentLeft, otherLeft),
          end: Math.max(currentRight, otherRight)
        });
      }

      // Snap center Y together
      if (Math.abs(currentCenterY - otherCenterY) < threshold) {
        snappedY = otherCenterY - size.height / 2;
        snapLines.push({
          type: 'horizontal',
          position: otherCenterY,
          color: 'blue',
          start: Math.min(currentLeft, otherLeft),
          end: Math.max(currentRight, otherRight)
        });
      }
    }

    return {
      position: { x: snappedX, y: snappedY },
      snapLines
    };
  };

  const applySnap = (position: Position, size: Size): SnapResult => {
    if (!enabled) return { position, snapLines: [] };

    // First snap to screen edges
    const edgeSnap = snapToEdges(position, size);
    
    // Then snap to other panels (using edge-snapped position)
    const panelSnap = snapToPanels(edgeSnap.position, size);

    // Combine snap lines
    return {
      position: panelSnap.position,
      snapLines: [...edgeSnap.snapLines, ...panelSnap.snapLines]
    };
  };

  return {
    applySnap,
    snapToEdges,
    snapToPanels
  };
}

export type { SnapLine, SnapResult };
