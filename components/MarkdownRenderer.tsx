
import React, { useState, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { generateTrainingImage } from '../services/geminiService';
import { RefreshCw, Image as ImageIcon, Maximize2, ShieldCheck, AlertCircle } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

const VisualGuideInline: React.FC<{ alt: string; prompt: string }> = ({ alt, prompt }) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isZoomed, setIsZoomed] = useState(false);
  const [error, setError] = useState(false);

  const fetchImage = useCallback(async () => {
    if (!prompt) return;
    setError(false);
    setLoading(true);
    try {
      const url = await generateTrainingImage(prompt);
      setImageUrl(url);
    } catch (e) {
      console.error("Renderer Image Error:", e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [prompt]);

  useEffect(() => {
    fetchImage();
  }, [fetchImage]);

  return (
    <div className="my-10 group relative max-w-2xl mx-auto lg:mx-0">
      <div 
        className={`relative bg-[#0a1222] border border-slate-700/50 rounded-[3rem] overflow-hidden shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)] transition-all duration-700 ${isZoomed ? 'scale-105 z-20' : 'scale-100 z-10'}`}
      >
        <div className="aspect-square relative flex items-center justify-center bg-slate-900/90">
          {loading ? (
            <div className="flex flex-col items-center gap-6">
              <div className="relative">
                <RefreshCw className="text-blue-500 animate-spin" size={48} strokeWidth={1.5} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <ShieldCheck className="text-blue-400 opacity-20" size={24} />
                </div>
              </div>
              <div className="flex flex-col items-center text-center">
                <span className="text-[11px] font-black text-blue-400 uppercase tracking-[0.4em] animate-pulse">Pictorial Engine</span>
                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-2 px-6">Synthesizing Tactical 8K HD View...</span>
              </div>
            </div>
          ) : imageUrl ? (
            <>
              <img 
                src={imageUrl} 
                alt={alt} 
                className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" 
              />
              <button 
                onClick={() => setIsZoomed(!isZoomed)}
                className="absolute top-6 right-6 p-3 bg-black/60 backdrop-blur-xl rounded-2xl text-white/70 hover:text-white opacity-0 group-hover:opacity-100 transition-all border border-white/10"
              >
                <Maximize2 size={20} />
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-6 text-slate-700 p-8 text-center">
              {error || !imageUrl ? (
                <>
                  <AlertCircle size={48} className="text-red-500/50" strokeWidth={1.5} />
                  <div className="space-y-2">
                    <span className="text-[11px] font-black uppercase tracking-widest block text-red-400">Synthesis Failed</span>
                    <p className="text-[10px] text-slate-500 max-w-[200px]">The Pictorial Engine encountered a quota or billing issue.</p>
                  </div>
                  <button 
                    onClick={fetchImage}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all"
                  >
                    Retry Synthesis
                  </button>
                </>
              ) : (
                <>
                  <ImageIcon size={64} strokeWidth={1} />
                  <span className="text-[11px] font-bold uppercase tracking-widest">Synthesis Blocked</span>
                </>
              )}
            </div>
          )}
          
          <div className="absolute top-6 left-6">
            <span className="px-5 py-2 bg-blue-600/90 backdrop-blur-xl border border-white/20 rounded-2xl text-[11px] font-black text-white uppercase tracking-[0.2em] shadow-2xl flex items-center gap-2">
              <ShieldCheck size={14} /> {alt.split(':')[0]}
            </span>
          </div>
        </div>
        
        <div className="p-6 bg-gradient-to-b from-slate-900/60 to-black/90 border-t border-slate-800/50">
          <div className="flex items-start gap-4">
            <div className="mt-1 p-2 bg-blue-500/10 rounded-xl">
              <ImageIcon size={18} className="text-blue-400" />
            </div>
            <p className="text-[12px] font-bold text-slate-300 leading-relaxed italic opacity-80">
              {prompt}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  return (
    <div className={`prose prose-invert prose-sm max-w-none ${className}`}>
      <ReactMarkdown
        components={{
          h1: ({node, ...props}) => <h1 className="text-3xl font-black text-white border-b-4 border-blue-600/30 pb-6 mb-10 tracking-tight" {...props} />,
          h2: ({node, ...props}) => <h2 className="text-xl font-bold text-blue-400 my-8 uppercase tracking-[0.25em] flex items-center gap-3" {...props} />,
          h3: ({node, ...props}) => <h3 className="text-lg font-black text-emerald-400 mt-12 mb-6 flex items-center gap-4 border-l-4 border-emerald-500 pl-6 bg-emerald-500/5 py-4 rounded-r-[2rem] shadow-sm" {...props} />,
          h4: ({node, ...props}) => <h4 className="text-md font-bold text-slate-100 mt-10 mb-5 border-b border-slate-800 pb-3" {...props} />,
          ul: ({node, ...props}) => <ul className="list-disc list-outside my-8 space-y-4 text-slate-300 ml-6" {...props} />,
          ol: ({node, ...props}) => <ol className="list-decimal list-outside my-8 space-y-5 text-slate-300 bg-slate-900/40 p-8 rounded-[2.5rem] border border-slate-800/60 shadow-inner" {...props} />,
          li: ({node, ...props}) => <li className="text-slate-200 leading-relaxed font-medium pl-3" {...props} />,
          strong: ({node, ...props}) => <strong className="text-blue-300 font-black tracking-wide bg-blue-500/10 px-1.5 py-0.5 rounded" {...props} />,
          p: ({node, ...props}) => <div className="mb-6 text-slate-300 leading-relaxed text-base" {...props} />,
          blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-blue-500/50 pl-8 my-10 italic text-slate-300 bg-blue-500/5 py-6 pr-8 rounded-r-[2.5rem] shadow-lg" {...props} />,
          a: ({node, ...props}) => <a className="text-blue-400 hover:text-blue-300 underline font-black transition-colors" {...props} />,
          img: ({node, ...props}) => {
            // Check for the "Visual Guide" alt tag to trigger pictorial component
            if (props.alt?.startsWith('Visual Guide')) {
              const parts = props.alt.split(':');
              const altTag = parts[0];
              const prompt = parts.slice(1).join(':').trim();
              return <VisualGuideInline alt={altTag} prompt={prompt} />;
            }
            return <img className="rounded-[3rem] shadow-[0_30px_90px_-15px_rgba(0,0,0,0.8)] border border-slate-700/50 my-10" {...props} />;
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;
