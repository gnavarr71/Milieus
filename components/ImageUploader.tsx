import React, { useState, useCallback, useRef } from 'react';
import { fileToBase64 } from '../utils/fileUtils';
import { ImageIcon } from './icons/ImageIcon';
import type { UploadedFile } from '../types';
import { TrashIcon } from './icons/TrashIcon';

interface ImageUploaderProps {
  onImageUpload: (file: UploadedFile | null) => void;
  id: string;
}

export function ImageUploader({ onImageUpload, id }: ImageUploaderProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File | null | undefined) => {
    if (file) {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        console.error("Unsupported file type:", file.type);
        // Here you could set an error state to inform the user
        return;
      }
      try {
        const base64 = await fileToBase64(file);
        setPreview(URL.createObjectURL(file));
        onImageUpload({
          name: file.name,
          type: file.type,
          size: file.size,
          base64: base64,
        });
      } catch (error) {
        console.error("Error converting file to base64", error);
        onImageUpload(null);
        setPreview(null);
      }
    } else {
      onImageUpload(null);
      setPreview(null);
    }
  }, [onImageUpload]);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    processFile(file);
  }, [processFile]);

  const handleRemoveImage = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setPreview(null);
    onImageUpload(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }, [onImageUpload]);

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    processFile(file);
    // Also update the inputRef in case the same file is dropped again
    if (inputRef.current) {
        inputRef.current.files = event.dataTransfer.files;
    }
  }, [processFile]);
  
  const baseClasses = "relative flex h-64 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors duration-200";
  const idleClasses = "border-gray-300 bg-gray-50 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:hover:border-gray-500 dark:hover:bg-gray-600";
  const draggingClasses = "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-900/50";


  return (
    <div className="mt-4">
      <div className="flex w-full items-center justify-center">
        <label
          htmlFor={id}
          className={`${baseClasses} ${isDragging ? draggingClasses : idleClasses}`}
          onDragEnter={handleDragOver} // Use onDragEnter as well for better browser compatibility
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {preview ? (
            <>
              <img src={preview} alt="Image preview" className="h-full w-full rounded-lg object-contain" />
              <button 
                onClick={handleRemoveImage}
                className="absolute top-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black bg-opacity-50 text-white transition-all hover:bg-opacity-75 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
                aria-label="Remove image"
              >
                <TrashIcon className="h-5 w-5" />
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center pb-6 pt-5">
              <ImageIcon className="mb-4 h-8 w-8 text-gray-500 dark:text-gray-400" />
              <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                <span className="font-semibold">Click to upload</span> or drag and drop
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">PNG, JPG, or WEBP</p>
            </div>
          )}
          <input ref={inputRef} id={id} type="file" className="hidden" onChange={handleFileChange} accept="image/png, image/jpeg, image/webp" />
        </label>
      </div>
    </div>
  );
}