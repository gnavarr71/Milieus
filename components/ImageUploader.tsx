import React, { useState, useCallback } from 'react';
import { fileToBase64 } from '../utils/fileUtils';
import { ImageIcon } from './icons/ImageIcon';
import type { UploadedFile } from '../types';

interface ImageUploaderProps {
  onImageUpload: (file: UploadedFile | null) => void;
  id: string;
}

export function ImageUploader({ onImageUpload, id }: ImageUploaderProps) {
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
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

  return (
    <div className="mt-4">
      <div className="flex w-full items-center justify-center">
        <label
          htmlFor={id}
          className="dark:hover:bg-bray-800 flex h-64 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:hover:border-gray-500 dark:hover:bg-gray-600"
        >
          {preview ? (
            <img src={preview} alt="Image preview" className="h-full w-full rounded-lg object-contain" />
          ) : (
            <div className="flex flex-col items-center justify-center pb-6 pt-5">
              <ImageIcon className="mb-4 h-8 w-8 text-gray-500 dark:text-gray-400" />
              <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                <span className="font-semibold">Click to upload</span> or drag and drop
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">PNG, JPG, or WEBP</p>
            </div>
          )}
          <input id={id} type="file" className="hidden" onChange={handleFileChange} accept="image/png, image/jpeg, image/webp" />
        </label>
      </div>
    </div>
  );
}