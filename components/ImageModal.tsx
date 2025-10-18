import React, { useState, useEffect, useRef } from 'react';
import { PlusIcon } from './icons/PlusIcon';
import { MinusIcon } from './icons/MinusIcon';
import { ResetIcon } from './icons/ResetIcon';

interface ImageModalProps {
  imageUrl: string;
  onClose: () => void;
}

export function ImageModal({ imageUrl, onClose }: ImageModalProps) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const dragStartRef = useRef({ x: 0, y: 0 });

  const MIN_SCALE = 0.5;
  const MAX_SCALE = 5;

  // Effect to handle 'Escape' key press
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Reset zoom and pan when image URL changes
  useEffect(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, [imageUrl]);

  const handleZoom = (delta: number) => {
    setScale(prevScale => {
      const newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, prevScale + delta));
      // If we zoom out to the original size, reset the position.
      if (newScale <= 1) {
        setPosition({ x: 0, y: 0 });
      }
      return newScale;
    });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1; // Invert for natural zoom
    handleZoom(delta * scale); // Adjust zoom speed based on current scale
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return; // Only allow dragging when zoomed in
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y
    };
    if (imageRef.current) {
        imageRef.current.style.cursor = 'grabbing';
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || scale <= 1) return;
    e.preventDefault();
    setPosition({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y
    });
  };

  const handleMouseUpOrLeave = () => {
    if(isDragging) {
      setIsDragging(false);
      if (imageRef.current) {
          imageRef.current.style.cursor = scale > 1 ? 'grab' : 'default';
      }
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (scale <= 1 || e.touches.length !== 1) return; // Only handle single-finger pan
    e.preventDefault(); // Prevents page scrolling on touch
    setIsDragging(true);
    dragStartRef.current = {
      x: e.touches[0].clientX - position.x,
      y: e.touches[0].clientY - position.y
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || scale <= 1 || e.touches.length !== 1) return;
    e.preventDefault();
    setPosition({
      x: e.touches[0].clientX - dragStartRef.current.x,
      y: e.touches[0].clientY - dragStartRef.current.y
    });
  };

  const handleTouchEnd = () => {
    handleMouseUpOrLeave(); // Reuse mouse up logic to end dragging state
  };
  
  const handleReset = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 transition-opacity overflow-hidden"
      aria-labelledby="image-modal-title"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUpOrLeave}
      onMouseLeave={handleMouseUpOrLeave}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <div
        className="relative h-full w-full"
        onClick={(e) => e.stopPropagation()}
        onWheel={handleWheel}
      >
        <img
          ref={imageRef}
          src={imageUrl}
          alt="Zoomed generated scene"
          className="absolute top-0 left-0 h-full w-full object-contain transition-transform duration-100 ease-out"
          style={{ 
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
            touchAction: 'none'
          }}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
        />
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-800 shadow-lg transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:bg-gray-800 dark:text-white"
          aria-label="Close image view"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Zoom Controls */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-white/20 p-2 shadow-lg backdrop-blur-sm dark:bg-gray-800/20">
            <button
                onClick={() => handleZoom(-0.2)}
                disabled={scale <= MIN_SCALE}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-800 shadow-md transition-all hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                aria-label="Zoom out"
            >
                <MinusIcon className="h-6 w-6" />
            </button>
            <button
                onClick={handleReset}
                disabled={scale === 1 && position.x === 0 && position.y === 0}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-800 shadow-md transition-all hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                aria-label="Reset zoom"
            >
                <ResetIcon className="h-6 w-6" />
            </button>
            <button
                onClick={() => handleZoom(0.2)}
                disabled={scale >= MAX_SCALE}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-800 shadow-md transition-all hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                aria-label="Zoom in"
            >
                <PlusIcon className="h-6 w-6" />
            </button>
        </div>
      </div>
    </div>
  );
}