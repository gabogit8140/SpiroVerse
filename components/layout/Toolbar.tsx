import React, { useState, useRef, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  Download,
  Ghost,
  ScanLine,
  Video,
  Square,
  Share2,
  Check,
  FileCode2,
  Box,
  Image as ImageIcon,
} from 'lucide-react';
import { ProjectionPlane } from '../../utils/exporters';

interface ToolbarProps {
  showProjection: boolean;
  showTrace: boolean;
  isRecording?: boolean;
  onToggleProjection: () => void;
  onToggleTrace: () => void;
  onDownloadPNG: () => void;
  onExportSVG: (plane: ProjectionPlane) => void;
  onExportOBJ: () => void;
  onToggleRecording: () => void;
  onShareLink: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  showProjection,
  showTrace,
  isRecording = false,
  onToggleProjection,
  onToggleTrace,
  onDownloadPNG,
  onExportSVG,
  onExportOBJ,
  onToggleRecording,
  onShareLink,
}) => {
  const [exportOpen, setExportOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleShare = () => {
    onShareLink();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={onToggleTrace}
        className={`backdrop-blur-md px-2.5 sm:px-3 py-2 rounded-full border shadow-lg transition-all flex items-center gap-1.5 text-xs font-semibold ${
          showTrace
            ? 'bg-pink-600/85 text-white border-pink-400/70'
            : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:text-white'
        }`}
        title="Show or hide the 3D floating ribbon"
      >
        {showTrace ? <Ghost size={15} /> : <ScanLine size={15} />}
        <span className="hidden lg:inline">{showTrace ? '3D Ribbon' : 'Ribbon Off'}</span>
      </button>

      <button
        type="button"
        onClick={onToggleProjection}
        className={`backdrop-blur-md px-2.5 sm:px-3 py-2 rounded-full border shadow-lg transition-all flex items-center gap-1.5 text-xs font-semibold ${
          showProjection
            ? 'bg-indigo-600/85 text-white border-indigo-400/70'
            : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:text-white'
        }`}
        title="Show or hide the 2 Walls & Floor projections"
      >
        {showProjection ? <Eye size={15} /> : <EyeOff size={15} />}
        <span className="hidden lg:inline">Walls &amp; Floor</span>
      </button>

      <button
        type="button"
        onClick={handleShare}
        className="backdrop-blur-md px-2.5 sm:px-3 py-2 rounded-full border bg-slate-900/80 hover:bg-slate-800 text-slate-200 border-slate-700 shadow-lg transition-all flex items-center gap-1.5 text-xs font-semibold"
        title="Copy shareable link for this pattern"
      >
        {copied ? <Check size={15} className="text-emerald-400" /> : <Share2 size={15} />}
        <span className="hidden sm:inline">{copied ? 'Copied!' : 'Share'}</span>
      </button>

      {isRecording ? (
        <button
          type="button"
          onClick={onToggleRecording}
          className="backdrop-blur-md px-3 py-2 rounded-full border bg-red-600 text-white border-red-400 animate-pulse shadow-lg flex items-center gap-1.5 text-xs font-semibold"
          title="Stop Video Recording"
        >
          <Square size={14} fill="currentColor" />
          <span>Stop Rec</span>
        </button>
      ) : (
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setExportOpen((o) => !o)}
            className="backdrop-blur-md px-2.5 sm:px-3 py-2 rounded-full border bg-cyan-600/90 hover:bg-cyan-500 text-white border-cyan-400/60 shadow-lg transition-all flex items-center gap-1.5 text-xs font-semibold"
            title="Export PNG, SVG, 3D OBJ, or Record Video"
          >
            <Download size={15} />
            <span className="hidden sm:inline">Export</span>
          </button>

          {exportOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-slate-900/95 backdrop-blur-lg border border-slate-700 rounded-xl shadow-2xl py-1.5 z-30 text-xs">
              <button
                type="button"
                onClick={() => {
                  onDownloadPNG();
                  setExportOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-slate-200 hover:bg-slate-800 flex items-center gap-2.5"
              >
                <ImageIcon size={14} className="text-cyan-400" /> Save PNG Snapshot
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportSVG('back');
                  setExportOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-slate-200 hover:bg-slate-800 flex items-center gap-2.5"
              >
                <FileCode2 size={14} className="text-indigo-400" /> Back Wall Vector (.SVG)
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportSVG('floor');
                  setExportOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-slate-200 hover:bg-slate-800 flex items-center gap-2.5"
              >
                <FileCode2 size={14} className="text-cyan-400" /> Floor Vector (.SVG)
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportOBJ();
                  setExportOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-slate-200 hover:bg-slate-800 flex items-center gap-2.5"
              >
                <Box size={14} className="text-emerald-400" /> 3D Model (.OBJ)
              </button>
              <div className="my-1 border-t border-slate-800" />
              <button
                type="button"
                onClick={() => {
                  onToggleRecording();
                  setExportOpen(false);
                }}
                className="w-full px-3.5 py-2 text-left text-rose-300 hover:bg-slate-800 flex items-center gap-2.5 font-medium"
              >
                <Video size={14} className="text-rose-400" /> Record Video...
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
