import React, { useState } from 'react';
import { DropZone } from './DropZone';
import { UploadedImage } from '../types';
import { editImage } from '../services/ai';

export const ImageEditor: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<UploadedImage | null>(null);
  const [prompt, setPrompt] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFilesAdded = (files: UploadedImage[]) => {
    // We only take the first image for editing
    if (files.length > 0) {
      // If there was a previous image, revoke its URL
      if (selectedImage) URL.revokeObjectURL(selectedImage.previewUrl);
      
      setSelectedImage(files[0]);
      setGeneratedImage(null);
      setError(null);
    }
  };

  const handleClear = () => {
      if (selectedImage) URL.revokeObjectURL(selectedImage.previewUrl);
      setSelectedImage(null);
      setGeneratedImage(null);
      setPrompt('');
      setError(null);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedImage || !prompt.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const result = await editImage(selectedImage.file, prompt);
      setGeneratedImage(result);
    } catch (err: any) {
      setError(err.message || 'Failed to generate image. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
      <div className="p-6 md:p-8">
        
        <div className="mb-6">
             <h2 className="text-lg font-semibold text-slate-800">AI Image Editor</h2>
             <p className="text-sm text-slate-500">Transform your reference images using text prompts with Gemini 2.5.</p>
        </div>

        {!selectedImage ? (
           <div className="space-y-4">
               <DropZone onFilesAdded={handleFilesAdded} disabled={loading} />
           </div>
        ) : (
           <div className="space-y-8">
               {/* Image Display Area */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   {/* Original */}
                   <div className="space-y-2">
                       <div className="flex justify-between items-center">
                           <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Original</span>
                           <button onClick={handleClear} disabled={loading} className="text-xs text-red-500 hover:text-red-600 hover:underline">
                               Remove
                           </button>
                       </div>
                       <div className="aspect-square relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                           <img 
                                src={selectedImage.previewUrl} 
                                alt="Original" 
                                className="w-full h-full object-contain"
                           />
                       </div>
                   </div>

                   {/* Generated */}
                   <div className="space-y-2">
                       <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Result</span>
                       <div className={`aspect-square relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center ${loading ? 'animate-pulse' : ''}`}>
                           {loading ? (
                               <div className="flex flex-col items-center gap-3 text-slate-400">
                                   <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
                                   <span className="text-sm font-medium">Processing...</span>
                               </div>
                           ) : generatedImage ? (
                               <img 
                                    src={generatedImage} 
                                    alt="Generated" 
                                    className="w-full h-full object-contain"
                               />
                           ) : (
                               <div className="text-slate-300 text-center px-6">
                                   <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 mx-auto mb-2 opacity-50">
                                       <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                                   </svg>
                                   <p className="text-sm">Result will appear here</p>
                               </div>
                           )}
                       </div>
                   </div>
               </div>

               {/* Controls */}
               <form onSubmit={handleGenerate} className="flex gap-3">
                   <div className="flex-grow">
                       <input 
                            type="text" 
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="Describe the change (e.g., 'Make it look like a pencil sketch')"
                            className="w-full px-4 py-3 rounded-lg border-2 border-slate-200 focus:border-yellow-400 focus:outline-none focus:ring-2 focus:ring-yellow-100 transition-all"
                            disabled={loading}
                       />
                   </div>
                   <button 
                        type="submit"
                        disabled={loading || !prompt.trim()}
                        className={`px-6 py-3 rounded-lg font-semibold text-white transition-all shadow-md
                            ${loading || !prompt.trim() 
                                ? 'bg-slate-300 cursor-not-allowed shadow-none' 
                                : 'bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 hover:shadow-lg'
                            }`}
                   >
                       {loading ? 'Generating...' : 'Generate'}
                   </button>
               </form>

               {error && (
                    <div className="p-4 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                        </svg>
                        {error}
                    </div>
               )}
           </div>
        )}
      </div>
    </div>
  );
};
