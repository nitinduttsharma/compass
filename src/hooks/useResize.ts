// src/hooks/useResize.ts
import { useState, useCallback, useRef } from 'react';

export type ResizeHandle = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';

interface Position {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

interface ResizeConstraints {
  minWidth: number;
  minHeight: number;
  maxWidth?: number;
  maxHeight?: number;
}

interface UseResizeOptions {
  position: Position;
  size: Size;
  constraints: ResizeConstraints;
  onResize: (position: Position, size: Size) => void;
  snapThreshold?: number;
}

export function useResize({
  position,
  size,
  constraints,
  onResize,
  snapThreshold = 20
}: UseResizeOptions) {
  const [isResizing, setIsResizing] = useState(false);
  const [activeHandle, setActiveHandle] = useState<ResizeHandle | null>(null);
  const startPosRef = useRef<{ mouse: Position; panel: Position; size: Size } | null>(null);

  // Calculate new position and size based on handle and mouse movement
  const calculateResize = useCallback(
    (handle: ResizeHandle, deltaX: number, deltaY: number) => {
      if (!startPosRef.current) return { position, size };

      const { panel: startPanel, size: startSize } = startPosRef.current;
      let newX = startPanel.x;
      let newY = startPanel.y;
      let newWidth = startSize.width;
      let newHeight = startSize.height;

      // Calculate based on which handle is being dragged
      switch (handle) {
        // Corners
        case 'nw':
          newX = startPanel.x + deltaX;
          newY = startPanel.y + deltaY;
          newWidth = startSize.width - deltaX;
          newHeight = startSize.height - deltaY;
          break;
        case 'ne':
          newY = startPanel.y + deltaY;
          newWidth = startSize.width + deltaX;
          newHeight = startSize.height - deltaY;
          break;
        case 'se':
          newWidth = startSize.width + deltaX;
          newHeight = startSize.height + deltaY;
          break;
        case 'sw':
          newX = startPanel.x + deltaX;
          newWidth = startSize.width - deltaX;
          newHeight = startSize.height + deltaY;
          break;
        
        // Edges
        case 'n':
          newY = startPanel.y + deltaY;
          newHeight = startSize.height - deltaY;
          break;
        case 'e':
          newWidth = startSize.width + deltaX;
          break;
        case 's':
          newHeight = startSize.height + deltaY;
          break;
        case 'w':
          newX = startPanel.x + deltaX;
          newWidth = startSize.width - deltaX;
          break;
      }

      // Apply constraints
      newWidth = Math.max(constraints.minWidth, newWidth);
      newHeight = Math.max(constraints.minHeight, newHeight);
      
      if (constraints.maxWidth) {
        newWidth = Math.min(constraints.maxWidth, newWidth);
      }
      if (constraints.maxHeight) {
        newHeight = Math.min(constraints.maxHeight, newHeight);
      }

      // Adjust position if size was constrained (for handles that move the panel)
      if (handle.includes('w')) {
        newX = startPanel.x + (startSize.width - newWidth);
      }
      if (handle.includes('n')) {
        newY = startPanel.y + (startSize.height - newHeight);
      }

      // Keep within viewport
      newX = Math.max(0, Math.min(newX, window.innerWidth - newWidth));
      newY = Math.max(0, Math.min(newY, window.innerHeight - newHeight));

      return {
        position: { x: newX, y: newY },
        size: { width: newWidth, height: newHeight }
      };
    },
    [constraints, position, size]
  );

  // Start resize
  const startResize = useCallback(
    (handle: ResizeHandle, mouseX: number, mouseY: number) => {
      setIsResizing(true);
      setActiveHandle(handle);
      startPosRef.current = {
        mouse: { x: mouseX, y: mouseY },
        panel: { ...position },
        size: { ...size }
      };
    },
    [position, size]
  );

  // Handle mouse move during resize
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isResizing || !activeHandle || !startPosRef.current) return;

      const deltaX = e.clientX - startPosRef.current.mouse.x;
      const deltaY = e.clientY - startPosRef.current.mouse.y;

      const { position: newPosition, size: newSize } = calculateResize(
        activeHandle,
        deltaX,
        deltaY
      );

      onResize(newPosition, newSize);
    },
    [isResizing, activeHandle, calculateResize, onResize]
  );

  // End resize
  const endResize = useCallback(() => {
    setIsResizing(false);
    setActiveHandle(null);
    startPosRef.current = null;
  }, []);

  return {
    isResizing,
    activeHandle,
    startResize,
    handleMouseMove,
    endResize
  };
}
