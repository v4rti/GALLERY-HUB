
import React, { useEffect, useState } from 'react';
import { getAllCharacters, fetchCharacterImages } from '../services/api';
import { UploadedImage } from '../types';

export const GalleryView: React.FC = () => {
  const [characters, setCharacters] = useState<string[]>([]);
  const [selectedChar, setSelectedChar] = useState<string | null>(null);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCharacters();
  }, []);

  // Cleanup object URLs to prevent memory leaks
  useEffect(() => {
    return () => {
      images.forEach(img => URL.revokeObjectURL(img.previewUrl));
    };
  }, [images]);

  const loadCharacters = async () => {
    const chars = await getAllCharacters();
    setCharacters(chars);
    if (chars.length > 0 && !selectedChar) {
        handleSelectChar(chars[0]);
    }
  };

  const handleSelectChar = async (charName: string) => {
    // Revoke previous images if switching directly
    images.forEach(img => URL.revokeObjectURL(img.previewUrl));
    
    setSelectedChar(charName);
    setLoading(true);
    try {
        const imgs = await fetchCharacterImages(charName);
        setImages(imgs);
    } catch (e) {
        console.error(e);
    } finally {
        setLoading(false);
    }
  };

  if (characters.length === 0) {
      return (
          <div className="text-center py-12 bg-white rounded-2xl shadow-sm border border-slate-100">
              <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                  </svg>
              </div>
              <h3 className="text-lg font-medium text-slate-900">No Galleries Found</h3>
              <p className="text-slate-500 mt-1">Upload images in the Uploader tab to see them here.</p>
          </div>
      );
  }

  return (
    <div className="flex flex-col md:flex-row gap-6 h-[600px]">
        {/* Sidebar */}
        <div className="w-full md:w-64 flex-shrink-0 bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 bg-slate-50">
                <h3 className="font-semibold text-slate-700">Characters</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {characters.map(char => (
                    <button
                        key={char}
                        onClick={() => handleSelectChar(char)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                            selectedChar === char 
                            ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' 
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        {char}
                    </button>
                ))}
            </div>
        </div>

        {/* Main View */}
        <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-100 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                <h2 className="font-bold text-lg text-slate-800">{selectedChar}</h2>
                <span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-500">{images.length} images</span>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                {loading ? (
                    <div className="flex items-center justify-center h-full text-slate-400">Loading...</div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {images.map(img => (
                            <div key={img.id} className="aspect-square rounded-lg overflow-hidden bg-white border border-slate-200 shadow-sm group relative">
                                <img src={img.previewUrl} alt="Gallery item" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};
