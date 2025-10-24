import React, { useState, useEffect } from 'react';
import { ImageIcon } from './icons/ImageIcon';
import { ZoomInIcon } from './icons/ZoomInIcon';
import { SparklesIcon } from './icons/SparklesIcon';
import { SunIcon } from './icons/SunIcon';
import { DownloadIcon } from './icons/DownloadIcon';
import { UpscaleIcon } from './icons/UpscaleIcon';

interface ResultDisplayProps {
  isLoading: boolean;
  isUpscaling: boolean;
  isModifying: boolean;
  isAdjustingLight: boolean;
  error: string | null;
  generatedImage: string | null;
  onUpscale: () => void;
  onDownload: () => void;
  onModify?: (prompt: string) => void;
  onAdjustLight?: (shadows: number, highlights: number) => void;
  onImageClick: (imageUrl: string) => void;
  showModificationControls?: boolean;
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
       <p className="text-sm text-center text-gray-500 dark:text-gray-400">Upscaling to 2048x2048. The image will update in place.</p>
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
       <p className="text-sm text-center text-gray-500 dark:text-gray-400">The AI is fine-tuning the shadows and highlights.</p>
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

export function ResultDisplay({ isLoading, isUpscaling, isModifying, isAdjustingLight, error, generatedImage, onUpscale, onDownload, onModify, onAdjustLight, onImageClick, showModificationControls = true }: ResultDisplayProps) {
  const [modificationPrompt, setModificationPrompt] = useState('');
  const [shadowsLevel, setShadowsLevel] = useState(0);
  const [highlightsLevel, setHighlightsLevel] = useState(0);
  const [resolution, setResolution] = useState<string | null>(null);
  
  const anyLoading = isLoading || isUpscaling || isModifying || isAdjustingLight;

  // Reset local state when the image source changes
  useEffect(() => {
    setShadowsLevel(0);
    setHighlightsLevel(0);
    setModificationPrompt('');
  }, [generatedImage]);

  useEffect(() => {
    if (generatedImage) {
      const img = new Image();
      img.onload = () => {
        setResolution(`${img.naturalWidth} x ${img.naturalHeight}`);
      };
      img.onerror = () => {
        setResolution(null);
      };
      img.src = generatedImage;
    } else {
      setResolution(null);
    }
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
              style={{ filter: `brightness(${1 + (highlightsLevel / 150) + (shadowsLevel / 200)})` }}
            />
            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black bg-opacity-0 opacity-0 transition-all group-hover:bg-opacity-50 group-hover:opacity-100">
              <ZoomInIcon className="h-16 w-16 text-white" />
            </div>
          </div>
           {resolution && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Resolution: {resolution} pixels
            </p>
           )}
           <div className="w-full max-w-md space-y-4">
              <div className="grid w-full grid-cols-2 gap-2">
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
                      Upscaling...
                    </>
                  ) : (
                    <>
                      <UpscaleIcon className="h-4 w-4 transition-transform group-hover:scale-110" />
                      Upscale (2048px)
                    </>
                  )}
                </button>
                <button
                  onClick={onDownload}
                  disabled={anyLoading}
                  className="group flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-lg transition-all hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-teal-400 dark:focus:ring-offset-gray-900"
                >
                  <DownloadIcon className="h-4 w-4 transition-transform group-hover:scale-110" />
                  Download PNG
                </button>
              </div>

              {showModificationControls && (
                <>
                  {/* Lighting Adjustment Section */}
                  <div className="w-full rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Shadows & Highlights</h4>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Preview adjustments with the sliders. The AI will perform a more advanced adjustment.
                      </p>
                      
                      {/* Shadows Slider */}
                      <div className="mt-4">
                        <label htmlFor="shadows-slider" className="block text-xs font-medium text-gray-600 dark:text-gray-400">Shadows</label>
                        <div className="mt-1 flex items-center gap-3">
                          <input
                            id="shadows-slider"
                            type="range"
                            min="-50"
                            max="50"
                            value={shadowsLevel}
                            onChange={(e) => setShadowsLevel(e.target.valueAsNumber)}
                            disabled={anyLoading}
                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                            aria-label="Adjust shadows level"
                          />
                          <span className="w-10 text-center text-sm font-mono text-gray-700 dark:text-gray-300">{shadowsLevel > 0 ? `+${shadowsLevel}` : shadowsLevel}</span>
                        </div>
                      </div>

                      {/* Highlights Slider */}
                      <div className="mt-3">
                        <label htmlFor="highlights-slider" className="block text-xs font-medium text-gray-600 dark:text-gray-400">Highlights</label>
                        <div className="mt-1 flex items-center gap-3">
                          <input
                            id="highlights-slider"
                            type="range"
                            min="-50"
                            max="50"
                            value={highlightsLevel}
                            onChange={(e) => setHighlightsLevel(e.target.valueAsNumber)}
                            disabled={anyLoading}
                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                            aria-label="Adjust highlights level"
                          />
                          <span className="w-10 text-center text-sm font-mono text-gray-700 dark:text-gray-300">{highlightsLevel > 0 ? `+${highlightsLevel}` : highlightsLevel}</span>
                        </div>
                      </div>

                      <button
                          onClick={() => onAdjustLight?.(shadowsLevel, highlightsLevel)}
                          disabled={anyLoading || (shadowsLevel === 0 && highlightsLevel === 0)}
                          className="group mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-lg transition-all hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-amber-300 dark:focus:ring-offset-gray-900"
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
                                  Apply Adjustments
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
                          onClick={() => onModify?.(modificationPrompt)}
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
                </>
              )}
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