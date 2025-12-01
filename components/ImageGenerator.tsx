
import React, { useState, useEffect } from 'react';
import { generateImageWithConfig } from '../services/ai';
import { getAllCharacters, fetchCharacterImages } from '../services/api';
import { UploadedImage } from '../types';

export const ImageGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState(false);

  // Reference logic
  const [characters, setCharacters] = useState<string[]>([]);
  const [selectedChar, setSelectedChar] = useState<string>('');
  const [maintainFace, setMaintainFace] = useState(false);
  const [refImagesCount, setRefImagesCount] = useState(0);

  useEffect(() => {
    checkKey();
    loadCharacters();
  }, []);

  useEffect(() => {
    if (selectedChar) {
      fetchCharacterImages(selectedChar).then(imgs => setRefImagesCount(imgs.length));
    } else {
      setRefImagesCount(0);
    }
  }, [selectedChar]);

  const checkKey = async () => {
    if ((window as any).aistudio) {
      const selected = await (window as any).aistudio.hasSelectedApiKey();
      setHasKey(selected);
    }
  };

  const loadCharacters = async () => {
    const chars = await getAllCharacters();
    setCharacters(chars);
  };

  const handleSelectKey = async () => {
    if ((window as any).aistudio) {
      await (window as any).aistudio.openSelectKey();
      checkKey();
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setLoading(true);
    setError(null);

    if (!hasKey) {
        await handleSelectKey();
    }

    try {
      let references: File[] = [];
      if (selectedChar) {
        const imgs = await fetchCharacterImages(selectedChar);
        // We limit to top 4 images to respect payload limits while giving good context
        references = imgs.slice(0, 4).map(i => i.file);
      }

      const result = await generateImageWithConfig(prompt, size, references, maintainFace);
      setGeneratedImage(result);
    } catch (err: any) {
      setError(err.message || "Generation failed. Ensure you have a paid project selected.");
    } finally {
      setLoading(false);
    }
  };

  if (!hasKey) {
      return (
          <div className="bg-white rounded-2xl p-8 text-center shadow-lg border border-slate-100">
              <h3 className="text-xl font-bold text-slate-800 mb-2">API Key Required</h3>
              <p className="text-slate-600 mb-6 max-w-md mx-auto">
                  To use the high-quality <b>Gemini 3 Pro Image</b> model, you must select a paid API key from your Google Cloud project.
              </p>
              <button 
                onClick={handleSelectKey}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                  Select API Key
              </button>
              <p className="text-xs text-slate-400 mt-4">
                  See <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="underline">billing documentation</a> for details.
              </p>
          </div>
      );
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
      <div className="p-6 md:p-8">
        <div className="mb-6 border-b border-slate-100 pb-4">
             <h2 className="text-lg font-semibold text-slate-800">Gemini 3 Pro Image Generator</h2>
             <p className="text-sm text-slate-500">Create high-fidelity assets for your story.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Controls */}
            <div className="lg:col-span-1 space-y-6">
                <form onSubmit={handleGenerate} className="space-y-6">
                    
                    {/* Character Reference Selector */}
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                        <label className="block text-sm font-bold text-slate-700 mb-2">Reference Character (Optional)</label>
                        <select 
                            value={selectedChar}
                            onChange={(e) => setSelectedChar(e.target.value)}
                            disabled={loading}
                            className="w-full px-3 py-2 rounded border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-blue-100 outline-none"
                        >
                            <option value="">-- No Reference --</option>
                            {characters.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        
                        {selectedChar && (
                            <div className="mt-3 space-y-2">
                                <p className="text-xs text-slate-500 flex items-center gap-1">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                                        <path fillRule="evenodd" d="M1 5.25A2.25 2.25 0 013.25 3h13.5A2.25 2.25 0 0119 5.25v9.5A2.25 2.25 0 0116.75 17H3.25A2.25 2.25 0 011 14.75v-9.5zm1.5 5.81v3.69c0 .414.336.75.75.75h13.5a.75.75 0 00.75-.75v-2.69l-2.22-2.219a.75.75 0 00-1.06 0l-1.91 1.909.47.47a.75.75 0 11-1.06 1.06L6.53 8.091a.75.75 0 00-1.06 0l-2.97 2.97z" clipRule="evenodd" />
                                    </svg>
                                    Using top 4 images from gallery
                                </p>
                                <label className="flex items-start gap-2 cursor-pointer group">
                                    <div className="relative flex items-center">
                                        <input 
                                            type="checkbox"
                                            checked={maintainFace}
                                            onChange={(e) => setMaintainFace(e.target.checked)}
                                            className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                                            disabled={loading}
                                        />
                                    </div>
                                    <div className="text-sm">
                                        <span className="font-medium text-slate-700 group-hover:text-blue-700">Maintain Face Features</span>
                                        <p className="text-xs text-slate-500">Instructs Gemini to strictly match facial structure.</p>
                                    </div>
                                </label>
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Prompt</label>
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="A cyberpunk street samurai standing in neon rain..."
                            className="w-full h-32 px-4 py-3 rounded-lg border border-slate-200 focus:border-yellow-400 focus:ring-yellow-400/50 resize-none"
                            disabled={loading}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Image Size</label>
                        <div className="grid grid-cols-3 gap-2">
                            {(['1K', '2K', '4K'] as const).map((s) => (
                                <button
                                    key={s}
                                    type="button"
                                    onClick={() => setSize(s)}
                                    disabled={loading}
                                    className={`py-2 px-3 rounded-md text-sm font-semibold border transition-all ${
                                        size === s 
                                        ? 'bg-slate-800 text-white border-slate-800' 
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button 
                        type="submit"
                        disabled={loading || !prompt.trim()}
                        className={`w-full py-3 rounded-lg font-bold text-white shadow-md transition-all
                            ${loading || !prompt.trim()
                                ? 'bg-slate-300 cursor-not-allowed'
                                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700'
                            }`}
                    >
                        {loading ? 'Generating...' : 'Generate Asset'}
                    </button>
                </form>

                {error && (
                    <div className="p-3 bg-red-50 text-red-600 text-sm rounded border border-red-100">
                        {error}
                    </div>
                )}
            </div>

            {/* Preview */}
            <div className="lg:col-span-2">
                <div className="aspect-square w-full rounded-xl bg-slate-900 flex items-center justify-center overflow-hidden border border-slate-800 relative">
                    {loading ? (
                        <div className="text-center">
                            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                            <p className="text-slate-400 animate-pulse">Dreaming up pixels...</p>
                        </div>
                    ) : generatedImage ? (
                        <img src={generatedImage} alt="Generated result" className="w-full h-full object-contain" />
                    ) : (
                        <div className="text-slate-600 flex flex-col items-center">
                             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-16 h-16 mb-2 opacity-50">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                             </svg>
                             <p>Preview Area</p>
                        </div>
                    )}
                    
                    {generatedImage && (
                        <div className="absolute bottom-4 right-4 flex gap-2">
                             <a 
                                href={generatedImage} 
                                download={`generated-${size}-${Date.now()}.png`}
                                className="bg-white/90 hover:bg-white text-slate-900 px-4 py-2 rounded-lg text-sm font-semibold shadow-lg transition-colors"
                             >
                                 Download
                             </a>
                        </div>
                    )}
                </div>
            </div>

        </div>
      </div>
    </div>
  );
};
