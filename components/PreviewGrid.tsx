
import React from 'react';
import { UploadedImage, SortOption } from '../types';

interface PreviewGridProps {
  images: UploadedImage[];
  selectedIds: Set<string>;
  sortOption: SortOption;
  onToggleSelect: (id: string) => void;
  onSelectAll: (select: boolean) => void;
  onSortChange: (option: SortOption) => void;
  onDeleteSelected: () => void;
  onDownloadSelected: () => void;
  disabled?: boolean;
}

export const PreviewGrid: React.FC<PreviewGridProps> = ({
  images,
  selectedIds,
  sortOption,
  onToggleSelect,
  onSelectAll,
  onSortChange,
  onDeleteSelected,
  onDownloadSelected,
  disabled
}) => {
  if (images.length === 0) return null;

  const allSelected = images.length > 0 && selectedIds.size === images.length;
  const selectionCount = selectedIds.size;

  return (
    <div className="mt-8">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-3 pb-4 border-b border-slate-100">
        
        {/* Left: Selection Controls */}
        <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-600 font-medium cursor-pointer hover:text-slate-900 select-none">
                <input 
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) => onSelectAll(e.target.checked)}
                    disabled={disabled}
                    className="w-4 h-4 text-yellow-500 rounded border-slate-300 focus:ring-yellow-400 focus:ring-offset-0 disabled:opacity-50"
                />
                Select All ({images.length})
            </label>
        </div>

        {/* Right: Actions & Sort */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            
            {/* Bulk Actions (Visible only when items selected) */}
            {selectionCount > 0 && (
                <div className="flex items-center gap-1 mr-2 animate-in fade-in slide-in-from-right-4 duration-200">
                    <button
                        onClick={onDownloadSelected}
                        disabled={disabled}
                        className="p-1.5 text-slate-500 hover:text-yellow-600 hover:bg-yellow-50 rounded-md transition-colors"
                        title="Download Selected"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                        </svg>
                    </button>
                    <button
                        onClick={onDeleteSelected}
                        disabled={disabled}
                        className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        title="Delete Selected"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                        </svg>
                    </button>
                    <div className="w-px h-4 bg-slate-300 mx-1"></div>
                </div>
            )}

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide hidden md:block">Sort by</span>
                <select
                    value={sortOption}
                    onChange={(e) => onSortChange(e.target.value as SortOption)}
                    disabled={disabled}
                    className="text-sm bg-white border border-slate-200 text-slate-700 rounded-md focus:ring-yellow-400 focus:border-yellow-400 block p-1.5 cursor-pointer hover:border-slate-300 transition-colors outline-none"
                >
                    <option value="date-desc">Newest First</option>
                    <option value="date-asc">Oldest First</option>
                    <option value="size-desc">Largest First</option>
                    <option value="size-asc">Smallest First</option>
                </select>
            </div>
        </div>
      </div>
      
      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {images.map((img) => {
          const isSelected = selectedIds.has(img.id);
          const isUploading = img.status === 'uploading';
          const isError = img.status === 'error';
          const isSuccess = img.status === 'success' || img.status === 'saved';

          return (
            <div 
                key={img.id} 
                onClick={() => !disabled && onToggleSelect(img.id)}
                className={`
                    group relative aspect-square rounded-lg overflow-hidden bg-slate-100 shadow-sm border cursor-pointer transition-all duration-200
                    ${isSelected ? 'border-yellow-500 ring-2 ring-yellow-400/50' : 'border-slate-200 hover:border-slate-300'}
                    ${isError ? 'border-red-400' : ''}
                `}
            >
              <img
                src={img.previewUrl}
                alt="Preview"
                className={`w-full h-full object-cover transition-transform duration-500 ${isSelected ? 'scale-105' : 'group-hover:scale-105'}`}
              />
              
              <div className={`absolute inset-0 bg-black/0 transition-colors duration-200 ${isSelected ? 'bg-black/10' : 'group-hover:bg-black/10'}`} />
              
              {/* Checkbox Overlay */}
              <div className="absolute top-2 left-2 z-10">
                  <div className={`
                    w-5 h-5 rounded border shadow-sm flex items-center justify-center transition-all duration-200
                    ${isSelected ? 'bg-yellow-500 border-yellow-600 text-white' : 'bg-white/80 border-slate-300 text-transparent hover:bg-white'}
                  `}>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                  </div>
              </div>
              
              {/* Status Overlays */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  {isUploading && (
                      <div className="bg-black/40 absolute inset-0 flex items-center justify-center backdrop-blur-[1px]">
                          <div className="text-center">
                              <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin mb-1 mx-auto"></div>
                              <span className="text-[10px] text-white font-medium">{Math.round(img.progress)}%</span>
                          </div>
                      </div>
                  )}
                  {isError && (
                      <div className="bg-red-500/80 absolute inset-0 flex items-center justify-center backdrop-blur-[1px]">
                           <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8 text-white">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008h-.008v-.008z" />
                           </svg>
                      </div>
                  )}
                  {img.status === 'success' && (
                      <div className="absolute top-2 right-2 bg-green-500 rounded-full p-0.5 shadow-sm animate-in zoom-in duration-300">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-white">
                             <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                      </div>
                  )}
              </div>

              <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <p className="text-[10px] text-white truncate font-mono">
                      {(img.file.size / 1024).toFixed(0)}kb
                  </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
