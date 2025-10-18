import React, { useState, useEffect } from 'react';
import { ImageIcon } from './icons/ImageIcon';
import { ZoomInIcon } from './icons/ZoomInIcon';
import { SparklesIcon } from './icons/SparklesIcon';
import { SunIcon } from './icons/SunIcon';

interface ResultDisplayProps {
  isLoading: boolean;
  isUpscaling: boolean;
  isModifying: boolean;
  isAdjustingLight: boolean;
  error: string | null;
  generatedImage: string | null;
  onUpscale: () => void;
  onModify: (prompt: string) => void;
  onAdjustLight: (level: number) => void;
  onImageClick: (imageUrl: string) => void;
}

const LoadingSpinner = () => (
    <div className="flex flex-col items-center justify-center gap-4">
      <svg className="h-12 w-12 animate-spin text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <p className="text-lg font-medium text-gray-600 dark:text-gray-400">Placing your furniture...</p>
       <p className="text-sm text-center text-gray-500 dark:text-gray-400">This can take a moment. The AI is hard at work designing your perfect scene!</p>
    </div>
);

const UpscalingSpinner = () => (
    <div className="flex flex-col items-center justify-center gap-4">
      <svg className="h-12 w-12 animate-spin text-purple-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <p className="text-lg font-medium text-gray-600 dark:text-gray-400">Enhancing resolution...</p>
       <p className="text-sm text-center text-gray-500 dark:text-gray-400">Upscaling to 2048x2048. Your download will start automatically.</p>
    </div>
);

const ModificationSpinner = () => (
    <div className="flex flex-col items-center justify-center gap-4">
      <svg className="h-12 w-12 animate-spin text-sky-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <p className="text-lg font-medium text-gray-600 dark:text-gray-400">Applying changes...</p>
       <p className="text-sm text-center text-gray-500 dark:text-gray-400">The AI is tweaking the scene based on your request.</p>
    </div>
);

const AdjustingLightSpinner = () => (
    <div className="flex flex-col items-center justify-center gap-4">
      <svg className="h-12 w-12 animate-spin text-amber-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <p className="text-lg font-medium text-gray-600 dark:text-gray-400">Adjusting lighting...</p>
       <p className="text-sm text-center text-gray-500 dark:text-gray-400">The AI is fine-tuning the light and shadows.</p>
    </div>
);

const Placeholder = () => (
    <div className="flex flex-col items-center justify-center gap-4">
        <ImageIcon className="h-16 w-16 text-gray-400 dark:text-gray-500" />
        <p className="text-lg font-medium text-gray-600 dark:text-gray-400">Your generated image will appear here</p>
        <p className="text-sm text-center text-gray-500 dark:text-gray-400">Upload an image and describe the scene to get started.</p>
    </div>
);

const ErrorDisplay = ({ message }: { message: string }) => (
    <div className="flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-red-400 bg-red-50 p-8 text-center dark:bg-red-900/20">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-lg font-semibold text-red-700 dark:text-red-300">Oops, something went wrong</p>
        <p className="text-sm text-red-600 dark:text-red-400">{message}</p>
    </div>
);

export function ResultDisplay({ isLoading, isUpscaling, isModifying, isAdjustingLight, error, generatedImage, onUpscale, onModify, onAdjustLight, onImageClick }: ResultDisplayProps) {
  const [modificationPrompt, setModificationPrompt] = useState('');
  const [lightingLevel, setLightingLevel] = useState(0);
  
  const anyLoading = isLoading || isUpscaling || isModifying || isAdjustingLight;

  // Reset local state when the image source changes
  useEffect(() => {
    setLightingLevel(0);
    setModificationPrompt('');
  }, [generatedImage]);

  return (
    <div className="relative flex h-full min-h-[400px] w-full items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-white p-6 shadow-inner dark:border-gray-600 dark:bg-gray-800/50">
      {/* Primary content area */}
      {error ? (
        <ErrorDisplay message={error} />
      ) : generatedImage ? (
        <div className={`flex w-full flex-col items-center gap-4 transition-opacity duration-300 ${anyLoading ? 'opacity-40' : 'opacity-100'}`}>
          <div className="group relative w-full cursor-pointer" onClick={() => onImageClick(generatedImage)}>
            <img 
              src={generatedImage} 
              alt="Generated scene" 
              className="h-full max-h-[calc(100vh-300px)] w-full rounded-lg object-contain shadow-lg transition-all duration-200"
              style={{ filter: `brightness(${1 + lightingLevel / 100})` }}
            />
            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black bg-opacity-0 opacity-0 transition-all group-hover:bg-opacity-50 group-hover:opacity-100">
              <ZoomInIcon className="h-16 w-16 text-white" />
            </div>
          </div>
           <div className="mt-2 w-full max-w-md space-y-4">
              <div className="mx-auto w-full max-w-xs">
                <button
                  onClick={onUpscale}
                  disabled={anyLoading}
                  className="group flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-lg transition-all hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-purple-400 dark:focus:ring-offset-gray-900"
                >
                  {isUpscaling ? (
                    <>
                      <svg className="h-5 w-5 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Upscaling & Downloading...
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transition-transform group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75l3 3m0 0l3-3m-3 3v-7.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Upscale & Download PNG
                    </>
                  )}
                </button>
              </div>

              {/* Lighting Adjustment Section */}
              <div className="w-full rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Adjust Light</h4>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Preview lighting changes with the slider, then apply them with AI.
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <SunIcon className="h-5 w-5 text-gray-400" />
                    <div className="relative w-full">
                       <span 
                          className="pointer-events-none absolute -top-8 transform-translateX(-1/2) rounded-md bg-indigo-100 px-2 py-1 text-xs font-semibold text-indigo-600 dark:bg-indigo-900 dark:text-indigo-200"
                          style={{ 
                              left: `calc(${(lightingLevel + 50)}% - 14px)`,
                          }}
                        >
                          {lightingLevel > 0 ? `+${lightingLevel}` : lightingLevel}
                        </span>
                      <input
                        type="range"
                        min="-50"
                        max="50"
                        value={lightingLevel}
                        onChange={(e) => setLightingLevel(e.target.valueAsNumber)}
                        disabled={anyLoading}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                        aria-label="Adjust lighting level"
                      />
                    </div>
                     <SunIcon className="h-7 w-7 text-gray-500" />
                  </div>
                  <button
                      onClick={() => onAdjustLight(lightingLevel)}
                      disabled={anyLoading || lightingLevel === 0}
                      className="group mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-lg transition-all hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-amber-300 dark:focus:ring-offset-gray-900"
                  >
                      {isAdjustingLight ? (
                          <>
                              <svg className="h-5 w-5 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Applying...
                          </>
                      ) : (
                          <>
                              <SunIcon className="h-4 w-4 transition-transform group-hover:scale-110" />
                              Apply Lighting
                          </>
                      )}
                  </button>
              </div>

              {/* Modification Section */}
              <div className="w-full rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Make Changes</h4>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Describe a change in English, German, or Spanish (e.g., "change the rug to a Persian style").
                  </p>
                  <textarea
                      value={modificationPrompt}
                      onChange={(e) => setModificationPrompt(e.target.value)}
                      placeholder={`e.g., add a cat... (EN)
e.g., füge eine Katze hinzu... (DE)
e.g., añade un gato... (ES)`}
                      className="mt-2 block w-full rounded-md border-gray-300 bg-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                      rows={4}
                      disabled={anyLoading}
                  />
                  <button
                      onClick={() => onModify(modificationPrompt)}
                      disabled={anyLoading || !modificationPrompt.trim()}
                      className="group mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-lg transition-all hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-sky-400 dark:focus:ring-offset-gray-900"
                  >
                      {isModifying ? (
                          <>
                              <svg className="h-5 w-5 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Applying...
                          </>
                      ) : (
                          <>
                              <SparklesIcon className="h-4 w-4 transition-transform group-hover:scale-110" />
                              Apply Changes
                          </>
                      )}
                  </button>
              </div>
            </div>
        </div>
      ) : (
        !anyLoading && <Placeholder />
      )}

      {/* Loading overlay */}
      {anyLoading && (
        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-white/50 dark:bg-gray-800/50">
          {isLoading && <LoadingSpinner />}
          {isUpscaling && <UpscalingSpinner />}
          {isModifying && <ModificationSpinner />}
          {isAdjustingLight && <AdjustingLightSpinner />}
        </div>
      )}
    </div>
  );
}