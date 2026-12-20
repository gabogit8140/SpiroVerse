import React from 'react';
import { useSpiroController } from './hooks/useSpiroController';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { InstallPrompt } from './components/InstallPrompt';
import { Toolbar } from './components/layout/Toolbar';
import { SpiroCanvas } from './components/SpiroCanvas';
import { RecordingModal } from './components/modals/RecordingModal';
import { PanelLeftOpen, PanelLeftClose, SlidersHorizontal } from 'lucide-react';

const App: React.FC = () => {
  const {
    config,
    activeConfig,
    setConfig,
    sequenceIndex,
    isSequenceActive,
    handleJumpToSlide,
    handleSequenceStepComplete,
    isSidebarOpen,
    setSidebarOpen,
    redrawTrigger,
    downloadTrigger,
    isRecording,
    isPlaying,
    stop,
    isRecordingModalOpen,
    setIsRecordingModalOpen,
    handlePlay,
    togglePause,
    toggleProjection,
    toggleTrace,
    handleDownload,
    handleExportSVG,
    handleExportOBJ,
    handleShareLink,
    handleOpenRecordingModal,
    handleStartRecording,
    fourierData,
    setFourierData,
    cameraPreset,
    cameraPresetTrigger,
    handleSelectCameraPreset,
    handleApplyPreset,
    handlePathsReady,
  } = useSpiroController();

  return (
    <div className="fixed inset-0 h-dvh w-full flex flex-col md:flex-row bg-slate-950 overflow-hidden font-sans text-slate-100">
      <RecordingModal
        isOpen={isRecordingModalOpen}
        onClose={() => setIsRecordingModalOpen(false)}
        onStartRecording={handleStartRecording}
      />

      <Header
        isSidebarOpen={isSidebarOpen}
        isPlaying={isPlaying}
        onToggleSidebar={() => setSidebarOpen(!isSidebarOpen)}
        onTogglePause={togglePause}
        onPlay={handlePlay}
      />

      <Sidebar
        isOpen={isSidebarOpen}
        setIsOpen={setSidebarOpen}
        config={config}
        setConfig={setConfig}
        fourierData={fourierData}
        setFourierData={setFourierData}
        onApplyPreset={handleApplyPreset}
        sequenceIndex={sequenceIndex}
        onJumpToSlide={handleJumpToSlide}
      />

      <div className="flex-1 relative flex flex-col min-h-0 min-w-0 w-full transition-all duration-300">
        {/* Top Overlay Bar: Setup button (left) + Quick Toolbar (right), never overlapping on phones */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center">
            {/* Always-visible Setup button on mobile/landscape when sidebar is closed */}
            {!isSidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="md:hidden backdrop-blur-md px-3 py-2 rounded-full bg-indigo-600/90 hover:bg-indigo-500 active:scale-95 text-white border border-indigo-400/70 shadow-lg flex items-center gap-1.5 text-xs font-semibold transition-all"
                title="Open Setup Menu"
                aria-label="Open Setup Menu"
              >
                <SlidersHorizontal size={15} />
                <span>Setup</span>
              </button>
            )}

            {/* Desktop Sidebar Toggle */}
            <button
              type="button"
              onClick={() => setSidebarOpen(!isSidebarOpen)}
              className="p-2 bg-slate-900/80 backdrop-blur-md text-white rounded-lg shadow-lg border border-slate-700 hover:bg-slate-800 transition-all hidden md:flex items-center gap-1.5 text-xs font-semibold group"
              title={isSidebarOpen ? 'Hide Controls' : 'Show Controls'}
              aria-label={isSidebarOpen ? 'Hide Controls' : 'Show Controls'}
            >
              {isSidebarOpen ? (
                <PanelLeftClose size={18} className="text-slate-400 group-hover:text-white" />
              ) : (
                <>
                  <PanelLeftOpen size={18} />
                  <span>Setup</span>
                </>
              )}
            </button>
          </div>

          <Toolbar
            showProjection={config.showProjection}
            showTrace={config.showTrace}
            isRecording={isRecording}
            onToggleProjection={toggleProjection}
            onToggleTrace={toggleTrace}
            onDownloadPNG={handleDownload}
            onExportSVG={handleExportSVG}
            onExportOBJ={handleExportOBJ}
            onToggleRecording={handleOpenRecordingModal}
            onShareLink={handleShareLink}
          />
        </div>

        <SpiroCanvas
          config={activeConfig}
          redrawTrigger={redrawTrigger}
          downloadTrigger={downloadTrigger}
          isRecording={isRecording}
          isPlaying={isPlaying}
          onStop={stop}
          onTogglePause={togglePause}
          onRestart={handlePlay}
          fourierData={fourierData}
          setFourierData={setFourierData}
          cameraPreset={cameraPreset}
          cameraPresetTrigger={cameraPresetTrigger}
          onSelectCameraPreset={handleSelectCameraPreset}
          onPathsReady={handlePathsReady}
          isSequenceActive={isSequenceActive}
          sequenceIndex={sequenceIndex}
          sequenceTotal={config.sequenceItems.length}
          onSequenceStepComplete={handleSequenceStepComplete}
        />
      </div>
      <InstallPrompt />
    </div>
  );
};

export default App;
