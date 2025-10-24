
import React, { useState, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { ResultDisplay } from './components/ResultDisplay';
import { ImageModal } from './components/ImageModal';
import { HistoryPanel } from './components/HistoryPanel';
import { SparklesIcon } from './components/icons/SparklesIcon';
import { generateImageFromPrompt, upscaleImage, modifyImage, adjustImageLevels } from './services/geminiService';
import type { UploadedFile } from './types';
import { handleDownload } from './utils/fileUtils';

/**
 * Parses an unknown error type and returns a user-friendly string.
 * @param error The error caught in a catch block.
 * @returns A user-friendly error message.
 */
const getFriendlyErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    
    if (message.includes('api_key') || message.includes('api key')) {
      return "There is an issue with the API key configuration. Please ensure it is valid and has the necessary permissions.";
    }
    if (message.includes('quota') || message.includes('rate limit')) {
      return "The request could not be completed due to high demand. Please try again in a few moments.";
    }
    if (message.includes('safety') || message.includes('blocked')) {
      return "The request was blocked for safety reasons. Please adjust your prompt or use a different image.";
    }
    if (message.includes('invalid argument')) {
      return "The format of the request is invalid. This could be due to a corrupted image or an unsupported prompt. Please try again with different inputs.";
    }
    // Return the original message for other specific errors from the SDK
    return error.message;
  }
  return "An unexpected error occurred. Please check the developer console for more details.";
};


export default function App() {
  // State for the main image generation
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);
  const [referenceFile, setReferenceFile] = useState<UploadedFile | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isUpscaling, setIsUpscaling] = useState<boolean>(false);
  const [isModifying, setIsModifying] = useState<boolean>(false);
  const [isAdjustingLevels, setIsAdjustingLevels] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // State for the variant image generation
  const [variantFile, setVariantFile] = useState<UploadedFile | null>(null);
  const [variantGeneratedImage, setVariantGeneratedImage] = useState<string | null>(null);
  const [isVariantLoading, setIsVariantLoading] = useState<boolean>(false);
  const [isVariantUpscaling, setIsVariantUpscaling] = useState<boolean>(false);
  const [isVariantModifying, setIsVariantModifying] = useState<boolean>(false);
  const [isVariantAdjustingLevels, setIsVariantAdjustingLevels] = useState<boolean>(false);
  const [variantError, setVariantError] = useState<string | null>(null);

  // State for the image zoom modal
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // State for generation history
  const [history, setHistory] = useState<string[]>([]);

  const addImagesToHistory = useCallback((images: string[]) => {
    // Use a Set to ensure uniqueness and add new images to the front
    setHistory(prevHistory => [...new Set([...images, ...prevHistory])]);
  }, []);

  const handleImageUpload = (file: UploadedFile | null) => {
    setUploadedFile(file);
    setGeneratedImage(null);
    setError(null);
    setVariantFile(null);
    setVariantGeneratedImage(null);
    setVariantError(null);
  };

  const handleReferenceUpload = (file: UploadedFile | null) => {
    setReferenceFile(file);
  };

  const handleVariantUpload = (file: UploadedFile | null) => {
    setVariantFile(file);
    if (file) {
      setVariantError(null);
    }
  };
  
  const handleGenerateClick = useCallback(async () => {
    if (!uploadedFile || (!prompt && !referenceFile)) {
      setError('Please upload a furniture image and provide a description or a reference scene.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);
    setVariantGeneratedImage(null);
    setVariantError(null);

    try {
      const result = await generateImageFromPrompt(
        uploadedFile.base64,
        uploadedFile.type,
        prompt,
        referenceFile ?? undefined
      );
      setGeneratedImage(result);
      addImagesToHistory([result]);
    } catch (e) {
      console.error(e);
      const errorMessage = getFriendlyErrorMessage(e);
      setError(`Image generation failed. ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  }, [uploadedFile, prompt, referenceFile, addImagesToHistory]);
  
  const handleGenerateVariantClick = useCallback(async () => {
    if (!variantFile) {
      setVariantError('Please upload a variant furniture image to generate a new scene.');
      return;
    }
    if (!generatedImage) {
      setVariantError('Cannot generate a variant without a main generated scene. Please generate a scene first.');
      return;
    }

    setIsVariantLoading(true);
    setVariantError(null);
    setVariantGeneratedImage(null);

    try {
      // Use the main generated scene as the reference image.
      const mimeType = generatedImage.substring(generatedImage.indexOf(':') + 1, generatedImage.indexOf(';'));
      const base64Data = generatedImage.split(',')[1];
      
      const referenceForVariant = {
        base64: base64Data,
        type: mimeType,
      };

      const result = await generateImageFromPrompt(
        variantFile.base64,
        variantFile.type,
        prompt, // Pass original prompt for context
        referenceForVariant,
        true // Indicate this is a variant generation
      );
      setVariantGeneratedImage(result);
      addImagesToHistory([result]);
    } catch (e) {
      console.error(e);
      const errorMessage = getFriendlyErrorMessage(e);
      setVariantError(`Variant generation failed. ${errorMessage}`);
    } finally {
      setIsVariantLoading(false);
    }
  }, [variantFile, generatedImage, prompt, addImagesToHistory]);

  const handleUpscaleClick = useCallback(async () => {
    if (!generatedImage) {
      setError('No image available to upscale.');
      return;
    }

    setIsUpscaling(true);
    setError(null);

    try {
      const mimeType = generatedImage.substring(generatedImage.indexOf(':') + 1, generatedImage.indexOf(';'));
      const base64Data = generatedImage.split(',')[1];
      
      const result = await upscaleImage(base64Data, mimeType);
      setGeneratedImage(result);
      addImagesToHistory([result]);
    } catch (e) {
      console.error(e);
      const errorMessage = getFriendlyErrorMessage(e);
      setError(`Upscaling failed. ${errorMessage}`);
    } finally {
      setIsUpscaling(false);
    }
  }, [generatedImage, addImagesToHistory]);

  const handleDownloadClick = useCallback(() => {
    if (!generatedImage) {
      setError('No image available to download.');
      return;
    }
    handleDownload(generatedImage, 'png');
  }, [generatedImage]);

  const handleVariantUpscaleClick = useCallback(async () => {
    if (!variantGeneratedImage) {
      setVariantError('No variant image available to upscale.');
      return;
    }

    setIsVariantUpscaling(true);
    setVariantError(null);

    try {
      const mimeType = variantGeneratedImage.substring(variantGeneratedImage.indexOf(':') + 1, variantGeneratedImage.indexOf(';'));
      const base64Data = variantGeneratedImage.split(',')[1];
      
      const result = await upscaleImage(base64Data, mimeType);
      setVariantGeneratedImage(result);
      addImagesToHistory([result]);
    } catch (e) {
      console.error(e);
      const errorMessage = getFriendlyErrorMessage(e);
      setVariantError(`Upscaling failed. ${errorMessage}`);
    } finally {
      setIsVariantUpscaling(false);
    }
  }, [variantGeneratedImage, addImagesToHistory]);

  const handleVariantDownloadClick = useCallback(() => {
    if (!variantGeneratedImage) {
        setVariantError('No variant image available to download.');
        return;
    }
    handleDownload(variantGeneratedImage, 'png');
  }, [variantGeneratedImage]);

  const handleModifyClick = useCallback(async (modificationPrompt: string) => {
    if (!generatedImage || !modificationPrompt.trim()) {
      setError('No image available to modify or prompt is empty.');
      return;
    }

    setIsModifying(true);
    setError(null);
    if (variantGeneratedImage) {
      setIsVariantModifying(true);
      setVariantError(null);
    }

    try {
      const mimeType = generatedImage.substring(generatedImage.indexOf(':') + 1, generatedImage.indexOf(';'));
      const base64Data = generatedImage.split(',')[1];
      
      // Process sequentially to avoid rate limiting
      const newMainImage = await modifyImage(base64Data, mimeType, modificationPrompt);

      let newVariantImage = null;
      if (variantGeneratedImage) {
        const variantMimeType = variantGeneratedImage.substring(variantGeneratedImage.indexOf(':') + 1, variantGeneratedImage.indexOf(';'));
        const variantBase64Data = variantGeneratedImage.split(',')[1];
        newVariantImage = await modifyImage(variantBase64Data, variantMimeType, modificationPrompt);
      }
      
      // Update state after all promises are resolved
      setGeneratedImage(newMainImage);
      const imagesForHistory = [newMainImage];
      if (newVariantImage) {
        setVariantGeneratedImage(newVariantImage);
        imagesForHistory.push(newVariantImage);
      }
      addImagesToHistory(imagesForHistory);

    } catch (e) {
      console.error(e);
      const errorMessage = getFriendlyErrorMessage(e);
      setError(`Modification failed. ${errorMessage}`);
      if (variantGeneratedImage) {
        setVariantError(`Variant modification failed. ${errorMessage}`);
      }
    } finally {
      setIsModifying(false);
      if (variantGeneratedImage) {
        setIsVariantModifying(false);
      }
    }
  }, [generatedImage, variantGeneratedImage, addImagesToHistory]);

  const handleAdjustLevelsClick = useCallback(async (shadows: number, highlights: number) => {
    if (!generatedImage) {
      setError('No image available to adjust.');
      return;
    }

    setIsAdjustingLevels(true);
    setError(null);
    if (variantGeneratedImage) {
      setIsVariantAdjustingLevels(true);
      setVariantError(null);
    }

    try {
      const mimeType = generatedImage.substring(generatedImage.indexOf(':') + 1, generatedImage.indexOf(';'));
      const base64Data = generatedImage.split(',')[1];
      
      // Process sequentially to avoid rate limiting
      const newMainImage = await adjustImageLevels(base64Data, mimeType, shadows, highlights);

      let newVariantImage = null;
      if (variantGeneratedImage) {
        const variantMimeType = variantGeneratedImage.substring(variantGeneratedImage.indexOf(':') + 1, variantGeneratedImage.indexOf(';'));
        const variantBase64Data = variantGeneratedImage.split(',')[1];
        newVariantImage = await adjustImageLevels(variantBase64Data, variantMimeType, shadows, highlights);
      }

      // Update state after all promises are resolved
      setGeneratedImage(newMainImage);
      const imagesForHistory = [newMainImage];
      if (newVariantImage) {
        setVariantGeneratedImage(newVariantImage);
        imagesForHistory.push(newVariantImage);
      }
      addImagesToHistory(imagesForHistory);

    } catch (e) {
      console.error(e);
      const errorMessage = getFriendlyErrorMessage(e);
      setError(`Lighting adjustment failed. ${errorMessage}`);
      if (variantGeneratedImage) {
        setVariantError(`Variant lighting adjustment failed. ${errorMessage}`);
      }
    } finally {
      setIsAdjustingLevels(false);
      if (variantGeneratedImage) {
        setIsVariantAdjustingLevels(false);
      }
    }
  }, [generatedImage, variantGeneratedImage, addImagesToHistory]);

  const handleSelectHistoryItem = (imageUrl: string) => {
    if (imageUrl === generatedImage) return;

    setGeneratedImage(imageUrl);
    setError(null);
    setVariantFile(null);
    setVariantGeneratedImage(null);
    setVariantError(null);
  };

  const isAnyActionInProgress = isLoading || isUpscaling || isVariantLoading || isVariantUpscaling || isModifying || isVariantModifying || isAdjustingLevels || isVariantAdjustingLevels;

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-800 antialiased dark:bg-gray-900 dark:text-gray-200">
      <Header />
      <main className="container mx-auto flex-grow px-4 py-8">
        {zoomedImage && <ImageModal imageUrl={zoomedImage} onClose={() => setZoomedImage(null)} />}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Left Column: Inputs */}
          <div className="flex flex-col space-y-6">
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
              <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300">1. Upload Furniture Image</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Select a clear picture of the furniture you want to place.
              </p>
              <ImageUploader id="furniture-uploader" onImageUpload={handleImageUpload} />
            </div>
            
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
              <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300">2. Describe the Target Scene</h2>
               <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Provide a reference image, a text description, or both to guide the AI.
              </p>
              
              <h3 className="mt-4 text-md font-semibold text-gray-600 dark:text-gray-400">Reference Image (Optional)</h3>
              <ImageUploader id="reference-uploader" onImageUpload={handleReferenceUpload} />

              <h3 className="mt-6 text-md font-semibold text-gray-600 dark:text-gray-400">Text Description (Optional)</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Further refine the scene with specific details.
              </p>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={`e.g., a cozy, sunlit living room... (English)
e.g., ein gemütliches, sonnendurchflutetes Wohnzimmer... (German)
e.g., una acogedora sala de estar soleada... (Spanish)`}
                className="mt-2 block w-full rounded-md border-gray-300 bg-gray-50 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400"
                rows={5}
              />
            </div>

            <button
              onClick={handleGenerateClick}
              disabled={isAnyActionInProgress || !uploadedFile || (!prompt && !referenceFile)}
              className="group flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-white font-semibold shadow-lg transition-all hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-indigo-400 dark:focus:ring-offset-gray-900"
            >
              {isLoading ? (
                <>
                  <svg className="h-5 w-5 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <SparklesIcon className="h-5 w-5 transition-transform group-hover:scale-110" />
                  Generate Scene
                </>
              )}
            </button>
             <p className="text-center text-xs text-gray-500 dark:text-gray-400">
                Images are generated with a 1:1 aspect ratio at the model's highest quality.
            </p>
          </div>

          {/* Right Column: Output */}
          <div className="flex flex-col space-y-6">
             <ResultDisplay
                isLoading={isLoading}
                isUpscaling={isUpscaling}
                isModifying={isModifying}
                isAdjustingLight={isAdjustingLevels}
                error={error}
                generatedImage={generatedImage}
                onUpscale={handleUpscaleClick}
                onDownload={handleDownloadClick}
                onModify={handleModifyClick}
                onAdjustLight={handleAdjustLevelsClick}
                onImageClick={setZoomedImage}
             />
             {generatedImage && !error && (
                <>
                  <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                      <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">Generate a Variant</h3>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                          Upload another furniture color or style to place it in the same generated scene.
                      </p>
                      <ImageUploader id="variant-uploader" onImageUpload={handleVariantUpload} />

                      <button
                          onClick={handleGenerateVariantClick}
                          disabled={isAnyActionInProgress || !variantFile}
                          className="group mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-6 py-3 font-semibold text-white shadow-lg transition-all hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-teal-400 dark:focus:ring-offset-gray-900"
                      >
                          {isVariantLoading ? (
                             <>
                              <svg className="h-5 w-5 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Generating Variant...
                            </>
                          ) : (
                            <>
                              <SparklesIcon className="h-5 w-5 transition-transform group-hover:scale-110" />
                              Generate with Variant
                            </>
                          )}
                      </button>
                  </div>
                  {(isVariantLoading || variantGeneratedImage || variantError) && (
                     <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                       <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">Variant Scene Result</h3>
                       <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                          Here is the new scene generated with your variant furniture.
                       </p>
                       <div className="mt-4">
                          <ResultDisplay
                            isLoading={isVariantLoading}
                            isUpscaling={isVariantUpscaling}
                            isModifying={isVariantModifying}
                            isAdjustingLight={isVariantAdjustingLevels}
                            error={variantError}
                            generatedImage={variantGeneratedImage}
                            onUpscale={handleVariantUpscaleClick}
                            onDownload={handleVariantDownloadClick}
                            onImageClick={setZoomedImage}
                            showModificationControls={false}
                          />
                       </div>
                     </div>
                  )}
                </>
             )}
             <HistoryPanel
                history={history}
                activeItem={generatedImage}
                onSelectItem={handleSelectHistoryItem}
             />
          </div>
        </div>
      </main>
    </div>
  );
}
