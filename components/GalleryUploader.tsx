
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { DropZone } from './DropZone';
import { PreviewGrid } from './PreviewGrid';
import { UploadedImage, UploadStatus, SortOption } from '../types';
import { saveImageToGallery, fetchCharacterImages, deleteImageFromDB } from '../services/api';

export const GalleryUploader: React.FC = () => {
  const [characterName, setCharacterName] = useState('');
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [globalStatus, setGlobalStatus] = useState<UploadStatus>(UploadStatus.IDLE);
  const [statusMessage, setStatusMessage] = useState('');
  
  // Selection & Sorting State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sortOption, setSortOption] = useState<SortOption>('date-desc');

  // Load debounce
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (characterName.trim().length > 1) {
        // Attempt to fetch existing images for this character
        try {
          const savedImages = await fetchCharacterImages(characterName.trim());
          // Merge saved images with current pending images that match the character (unlikely scenario but safe)
          setImages(prev => {
            // Keep pending files that user just dropped but hasn't uploaded yet
            const pending = prev.filter(img => img.status === 'pending');
            const newSet = [...savedImages, ...pending];
            return newSet;
          });
        } catch (e) {
          console.error("Failed to fetch gallery", e);
        }
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [characterName]);

  // Derived state: Sorted Images
  const sortedImages = useMemo(() => {
    const sorted = [...images];
    sorted.sort((a, b) => {
      switch (sortOption) {
        case 'date-desc': return b.timestamp - a.timestamp;
        case 'date-asc': return a.timestamp - b.timestamp;
        case 'size-desc': return b.file.size - a.file.size;
        case 'size-asc': return a.file.size - b.file.size;
        default: return 0;
      }
    });
    return sorted;
  }, [images, sortOption]);

  const handleFilesAdded = (newFiles: UploadedImage[]) => {
    setImages((prev) => [...prev, ...newFiles]);
    if (globalStatus !== UploadStatus.UPLOADING) {
        setGlobalStatus(UploadStatus.IDLE);
        setStatusMessage('Files ready to save.');
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = (select: boolean) => {
    if (select) {
      setSelectedIds(new Set(images.map(img => img.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleDeleteSelected = async () => {
    // 1. Identify which images are saved vs pending
    const idsToDelete = Array.from(selectedIds);
    
    // 2. Delete from DB if saved
    for (const id of idsToDelete) {
        const img = images.find(i => i.id === id);
        if (img && (img.status === 'saved' || img.status === 'success')) {
            await deleteImageFromDB(id);
        }
        if (img) URL.revokeObjectURL(img.previewUrl);
    }

    // 3. Update State
    setImages(prev => prev.filter(img => !selectedIds.has(img.id)));
    setSelectedIds(new Set());
  };

  const handleDownloadSelected = () => {
    images.forEach(img => {
      if (selectedIds.has(img.id)) {
        const link = document.createElement('a');
        link.href = img.previewUrl;
        link.download = img.file.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    });
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!characterName.trim()) {
      setGlobalStatus(UploadStatus.ERROR);
      setStatusMessage('Please enter a character name.');
      return;
    }

    const pendingImages = images.filter(img => img.status === 'pending' || img.status === 'error');

    if (pendingImages.length === 0) {
      setGlobalStatus(UploadStatus.ERROR);
      setStatusMessage('No new images to save.');
      return;
    }

    setGlobalStatus(UploadStatus.UPLOADING);
    setStatusMessage(`Saving ${pendingImages.length} images...`);

    let successCount = 0;
    let failCount = 0;

    for (const img of pendingImages) {
        setImages(prev => prev.map(i => i.id === img.id ? { ...i, status: 'uploading', progress: 0 } : i));

        try {
            const result = await saveImageToGallery(characterName, img, (progress) => {
                setImages(prev => prev.map(i => i.id === img.id ? { ...i, progress } : i));
            });

            if (result.success) {
                setImages(prev => prev.map(i => i.id === img.id ? { ...i, status: 'success', progress: 100 } : i));
                successCount++;
            } else {
                setImages(prev => prev.map(i => i.id === img.id ? { ...i, status: 'error', progress: 0 } : i));
                failCount++;
            }
        } catch (err) {
            setImages(prev => prev.map(i => i.id === img.id ? { ...i, status: 'error', progress: 0 } : i));
            failCount++;
        }
    }

    if (failCount === 0) {
        setGlobalStatus(UploadStatus.SUCCESS);
        setStatusMessage(`Successfully saved ${successCount} images to gallery "${characterName}".`);
        
        setTimeout(() => {
             setImages(prev => prev.map(i => i.status === 'success' ? { ...i, status: 'saved' } : i));
             setGlobalStatus(UploadStatus.IDLE);
        }, 3000);

    } else {
        setGlobalStatus(UploadStatus.ERROR);
        setStatusMessage(`Save finished. ${successCount} success, ${failCount} failed.`);
    }
  };

  const isUploading = globalStatus === UploadStatus.UPLOADING;
  const pendingCount = images.filter(i => i.status === 'pending' || i.status === 'error').length;

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
      
      {isUploading && (
         <div className="h-1 w-full bg-slate-100">
            <div className="h-full bg-yellow-400 animate-progress origin-left"></div>
         </div>
      )}

      <div className="p-6 md:p-8">
        <form onSubmit={handleUpload} className="space-y-8">
          
          {/* Character Name Input */}
          <div className="space-y-3">
            <label htmlFor="charName" className="block text-sm font-semibold text-slate-700">
              Character Identifier
            </label>
            <div className="relative">
                <input
                    id="charName"
                    type="text"
                    value={characterName}
                    onChange={(e) => setCharacterName(e.target.value)}
                    placeholder="e.g. Cyberpunk_Samurai_01"
                    disabled={isUploading}
                    className="block w-full rounded-lg border-slate-200 bg-slate-50 p-3 text-slate-900 placeholder:text-slate-400 focus:border-yellow-400 focus:ring-yellow-400 focus:ring-opacity-50 focus:bg-white transition-all outline-none border-2"
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                     <span className="text-xs font-mono uppercase">ID</span>
                </div>
            </div>
            <p className="text-xs text-slate-500">
              Enter a name to load existing images or create a new gallery. Images are saved permanently in your browser.
            </p>
          </div>

          {/* Drop Zone */}
          <div className="space-y-3">
             <label className="block text-sm font-semibold text-slate-700">
              Reference Images
            </label>
            <DropZone onFilesAdded={handleFilesAdded} disabled={isUploading} />
          </div>

          {/* Preview Grid with Sort & Select */}
          <PreviewGrid 
            images={sortedImages} 
            selectedIds={selectedIds}
            sortOption={sortOption}
            onToggleSelect={handleToggleSelect}
            onSelectAll={handleSelectAll}
            onSortChange={setSortOption}
            onDeleteSelected={handleDeleteSelected}
            onDownloadSelected={handleDownloadSelected}
            disabled={isUploading} 
          />

          {/* Status Message */}
          {statusMessage && (
            <div className={`p-4 rounded-lg flex items-start gap-3 ${
                globalStatus === UploadStatus.ERROR ? 'bg-red-50 text-red-700 border border-red-100' :
                globalStatus === UploadStatus.SUCCESS ? 'bg-green-50 text-green-700 border border-green-100' :
                'bg-slate-50 text-slate-600'
            }`}>
                <div className="mt-0.5 shrink-0">
                    {globalStatus === UploadStatus.ERROR && (
                         <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                         </svg>
                    )}
                    {globalStatus === UploadStatus.SUCCESS && (
                         <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                         </svg>
                    )}
                    {globalStatus === UploadStatus.UPLOADING && (
                        <svg className="animate-spin h-5 w-5 text-slate-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    )}
                </div>
                <span className="text-sm font-medium leading-relaxed">{statusMessage}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
             <span className="text-xs text-slate-400 font-medium">
                {pendingCount > 0 ? `${pendingCount} new files pending` : (images.length > 0 ? 'Gallery saved locally' : 'No files selected')}
             </span>
             <button
                type="submit"
                disabled={isUploading || pendingCount === 0}
                className={`
                    px-8 py-3 rounded-lg font-semibold shadow-md transition-all duration-200
                    ${isUploading || pendingCount === 0
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                        : 'bg-slate-900 text-white hover:bg-slate-800 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0'
                    }
                `}
             >
                {isUploading ? 'Saving...' : 'Save to Gallery'}
             </button>
          </div>

        </form>
      </div>
    </div>
  );
};
