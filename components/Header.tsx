
import React from 'react';
import { SparklesIcon } from './icons/SparklesIcon';

export function Header() {
  return (
    <header className="border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      <div className="container mx-auto flex items-center justify-center gap-4 px-4 py-5 text-center">
        <SparklesIcon className="h-8 w-8 text-indigo-500" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-white">
            Furniture Scene Creator
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Reimagine your furniture in any setting with the power of AI
          </p>
        </div>
      </div>
    </header>
  );
}
