import React from 'react';
import { useSpiroController } from './hooks/useSpiroController';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { InstallPrompt } from './components/InstallPrompt';
import { Toolbar } from './components/layout/Toolbar';
import { SpiroCanvas } from './components/SpiroCanvas';
import { RecordingModal } from './components/modals/RecordingModal';
import { PanelLeftOpen, PanelLeftClose } from 'lucide-react';

const App: React.FC = () => {
  const {
    config,
    setConfig,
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
    <div className="h-screen w-screen flex flex-col md:flex-row bg-slate-950 overflow-hidden font-sans text-slate-100">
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
      />

      <div className="flex-1 relative flex flex-col min-h-0 w-full transition-all duration-300">
        {/* Desktop Sidebar Toggle */}
        <button
          type="button"
          onClick={() => setSidebarOpen(!isSidebarOpen)}
          className="absolute top-3 left-3 z-20 p-2 bg-slate-900/80 backdrop-blur-md text-white rounded-lg shadow-lg border border-slate-700 hover:bg-slate-800 transition-all hidden md:flex items-center justify-center group"
          title={isSidebarOpen ? 'Hide Controls' : 'Show Controls'}
        >
          {isSidebarOpen ? (
            <PanelLeftClose size={18} className="text-slate-400 group-hover:text-white" />
          ) : (
            <PanelLeftOpen size={18} />
          )}
        </button>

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

        <SpiroCanvas
          config={config}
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
        />
      </div>
      <InstallPrompt />
    </div>
  );
};

export default App;
