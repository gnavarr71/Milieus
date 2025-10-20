import React from 'react';

interface HistoryPanelProps {
  history: string[];
  activeItem: string | null;
  onSelectItem: (imageUrl: string) => void;
}

export function HistoryPanel({ history, activeItem, onSelectItem }: HistoryPanelProps) {
  if (history.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">Generation History</h3>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Click a thumbnail to load a previous generation for further editing.
      </p>
      <div className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-3 lg:grid-cols-4">
        {history.map((imageUrl, index) => (
          <div
            key={`${index}-${imageUrl.substring(imageUrl.length - 10)}`}
            onClick={() => onSelectItem(imageUrl)}
            className={`relative aspect-square cursor-pointer overflow-hidden rounded-lg transition-all duration-200 hover:scale-105 ${
              activeItem === imageUrl
                ? 'ring-4 ring-indigo-500 ring-offset-2 ring-offset-white dark:ring-offset-gray-800'
                : 'ring-1 ring-gray-300 dark:ring-gray-600'
            }`}
            aria-label={`Load history item ${index + 1}`}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelectItem(imageUrl)}
          >
            <img
              src={imageUrl}
              alt={`History item ${index + 1}`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
