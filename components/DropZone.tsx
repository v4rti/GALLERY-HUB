
import React, { useCallback, useState, useRef } from 'react';
import { UploadedImage } from '../types';

interface DropZoneProps {
  onFilesAdded: (newFiles: UploadedImage[]) => void;
  disabled?: boolean;
}

export const DropZone: React.FC<DropZoneProps> = ({ onFilesAdded, disabled }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback((files: FileList | null) => {
    if (!files) return;

    const newImages: UploadedImage[] = [];
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    const now = Date.now();

    Array.from(files).forEach((file, index) => {
      if (validTypes.includes(file.type)) {
        newImages.push({
          id: Math.random().toString(36).substring(7) + '-' + now,
          file,
          previewUrl: URL.createObjectURL(file),
          timestamp: now + index, 
          status: 'pending',
          progress: 0
        });
      } else {
        alert(`Skipped ${file.name}: Invalid file type. Only JPG, PNG, and WebP allowed.`);
      }
    });

    if (newImages.length > 0) {
      onFilesAdded(newImages);
    }
    
    // Reset input
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  }, [onFilesAdded]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    processFiles(e.dataTransfer.files);
  };

  const handleClick = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div
      onClick={handleClick}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-xl transition-all duration-300 cursor-pointer overflow-hidden
        ${disabled ? 'opacity-50 cursor-not-allowed bg-slate-100 border-slate-300' : ''}
        ${isDragging 
            ? 'border-yellow-500 bg-yellow-50 scale-[1.01] shadow-lg shadow-yellow-100' 
            : 'border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-400'}
      `}
    >
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple
        accept="image/png, image/jpeg, image/jpg, image/webp"
        onChange={(e) => processFiles(e.target.files)}
        disabled={disabled}
      />

      <div className="z-10 text-center px-4">
        <div className={`mx-auto mb-3 h-12 w-12 rounded-full flex items-center justify-center transition-colors ${isDragging ? 'bg-yellow-100 text-yellow-600' : 'bg-slate-100 text-slate-500'}`}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
        </div>
        <p className="text-sm font-medium text-slate-900">
          {isDragging ? 'Drop images now' : 'Click to upload or drag and drop'}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          PNG, JPG, WebP (max 10MB)
        </p>
      </div>
    </div>
  );
};
