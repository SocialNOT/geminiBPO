import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { initAuth, saveReportToFirestore, subscribeToUserReports } from './services/firebase';
import { analyzeAudioCall } from './services/gemini';
import FileUpload from './components/FileUpload';
import AnalysisDisplay from './components/AnalysisDisplay';
import { BPOAnalysis, FirestoreReport } from './types';

export default function App() {
  const [userId, setUserId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<BPOAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [history, setHistory] = useState<FirestoreReport[]>([]);
  const [showHistoryMobile, setShowHistoryMobile] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Initialize Authentication
  useEffect(() => {
    const unsubscribe = initAuth((user) => {
      setUserId(user ? user.uid : null);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to History
  useEffect(() => {
    if (!userId) {
      setHistory([]);
      return;
    }
    const unsubscribe = subscribeToUserReports(userId, (reports) => {
      setHistory(reports);
    });
    return () => unsubscribe();
  }, [userId]);

  // Handle audio URL creation
  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setAudioUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setAudioUrl(null);
    }
  }, [file]);

  const handleAnalyze = useCallback(async () => {
    if (!file) {
      setError("Please select an audio file first.");
      return;
    }
    if (!userId) return;

    setIsLoading(true);
    setError(null);
    
    setAnalysisResult(null);

    try {
      const result = await analyzeAudioCall(file);
      setAnalysisResult(result);
      await saveReportToFirestore(userId, file.name, result);
    } catch (e: any) {
      console.error("Analysis failed:", e);
      setError(e.message || "An unexpected error occurred during analysis.");
    } finally {
      setIsLoading(false);
    }
  }, [file, userId]);

  const loadHistoryItem = (report: FirestoreReport) => {
    setAnalysisResult(report);
    setFile(null); // Clear current file input as we are viewing history
    setError(null);
    setShowHistoryMobile(false); // Close mobile menu if open
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startNewAnalysis = () => {
    setAnalysisResult(null);
    setFile(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row">
      
      {/* Sidebar / History Panel */}
      <div className={`
        fixed inset-y-0 left-0 z-30 bg-white border-r border-gray-200 transform transition-all duration-300 ease-in-out
        md:relative flex flex-col print:hidden
        ${showHistoryMobile ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}
        md:translate-x-0
        ${isSidebarOpen ? 'md:w-72' : 'md:w-0 md:border-r-0 md:overflow-hidden'}
        w-72
      `}>
        {/* Inner container fixed width to prevent content squishing during width transition */}
        <div className="w-72 h-full flex flex-col">
          <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-indigo-600 text-white">
            <h2 className="font-bold text-lg flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              History
            </h2>
            <button onClick={() => setShowHistoryMobile(false)} className="md:hidden">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            <button 
              onClick={startNewAnalysis}
              className="w-full flex items-center gap-3 p-3 rounded-lg text-sm font-medium transition-colors text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 mb-4"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
              New Analysis
            </button>

            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">Recent Reports</h3>
            
            {history.length === 0 && (
               <div className="text-sm text-gray-400 p-4 text-center italic">No history found.</div>
            )}

            {history.map((item, idx) => (
              <button
                key={idx}
                onClick={() => loadHistoryItem(item)}
                className={`w-full text-left p-3 rounded-lg text-sm border transition-all hover:shadow-sm group
                  ${analysisResult === item 
                    ? 'bg-white border-indigo-500 shadow-md ring-1 ring-indigo-100' 
                    : 'bg-white border-transparent hover:border-gray-200 hover:bg-gray-50'
                  }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <span className="font-semibold text-gray-700 truncate w-32" title={item.filename}>{item.filename}</span>
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                    item.qualityScore >= 4 ? 'bg-green-100 text-green-700' : 
                    item.qualityScore >= 3 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {item.qualityScore.toFixed(1)}
                  </span>
                </div>
                <div className="text-xs text-gray-400 flex justify-between">
                  <span>{new Date(item.timestamp).toLocaleDateString()}</span>
                  <span className="group-hover:text-indigo-500 transition-colors">View &rarr;</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Overlay */}
      {showHistoryMobile && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden print:hidden"
          onClick={() => setShowHistoryMobile(false)}
        ></div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden h-screen">
        <header className="bg-white border-b border-gray-200 p-4 flex justify-between items-center shadow-sm z-10 print:hidden">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger */}
            <button 
              className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              onClick={() => setShowHistoryMobile(true)}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
            
            {/* Desktop Sidebar Toggle */}
            <button 
              className="hidden md:block p-2 text-gray-600 hover:bg-gray-100 rounded-lg mr-2 transition-colors"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              title={isSidebarOpen ? "Collapse Sidebar" : "Expand Sidebar"}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">
              <span className="text-indigo-600">Gemini</span> BPO Analyst <span className="text-xs font-normal text-gray-400 px-2 border border-gray-200 rounded-full ml-2">PRO</span>
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <div className={`w-2 h-2 rounded-full ${userId ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
            <span className="hidden sm:inline">{userId ? "Connected" : "Connecting..."}</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-gray-50/50">
          <div className="max-w-4xl mx-auto pb-20">
            
            {/* New Analysis Mode */}
            {!analysisResult && !isLoading && (
              <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100 max-w-2xl mx-auto mt-10">
                <div className="text-center mb-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-600 mb-4">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900">Start Quality Analysis</h2>
                  <p className="text-gray-500 mt-2">Upload a call recording to generate actionable insights, sub-scores, and coaching points.</p>
                </div>
                
                <FileUpload 
                  onFileSelect={(f) => {
                    setFile(f);
                    setError(null);
                  }} 
                  selectedFile={file}
                  disabled={isLoading}
                />

                {/* Audio Preview before Analysis */}
                {audioUrl && (
                  <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="text-xs font-semibold text-gray-500 uppercase mb-2">Preview Audio</div>
                    <audio controls src={audioUrl} className="w-full h-10" />
                  </div>
                )}

                <div className="mt-8">
                  <button
                    onClick={handleAnalyze}
                    disabled={!file || isLoading || !userId}
                    className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg transition-all duration-200 flex items-center justify-center gap-2
                      ${!file || isLoading || !userId
                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-indigo-200 hover:-translate-y-0.5'
                      }`}
                  >
                     {isLoading ? (
                        <>
                          <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Processing Call...
                        </>
                      ) : `Analyze Call Quality`}
                  </button>
                </div>

                {error && (
                  <div className="mt-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-start gap-3">
                    <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <div><p className="font-bold">Error</p><p className="text-sm opacity-90">{error}</p></div>
                  </div>
                )}
              </div>
            )}

            {/* Loading State */}
            {isLoading && (
              <div className="flex flex-col items-center justify-center h-96">
                <div className="relative w-24 h-24 mb-8">
                  <div className="absolute top-0 left-0 w-full h-full border-4 border-indigo-100 rounded-full"></div>
                  <div className="absolute top-0 left-0 w-full h-full border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                </div>
                <h3 className="text-xl font-bold text-gray-800">Analyzing Conversation</h3>
                <p className="text-gray-500 mt-2">Transcribing audio and evaluating soft skills...</p>
              </div>
            )}

            {/* Results Display */}
            {analysisResult && !isLoading && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                
                {/* If this is a NEW analysis (we have a file URL), show audio player */}
                {audioUrl && !file ? null : (
                   file && audioUrl && (
                    <div className="mb-6 bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4 print:hidden">
                      <div className="bg-indigo-100 p-2 rounded-full text-indigo-600">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" /></svg>
                      </div>
                      <div className="flex-1">
                        <div className="text-xs font-bold text-gray-500 uppercase mb-1">Recording Playback</div>
                        <audio controls src={audioUrl} className="w-full h-8" />
                      </div>
                    </div>
                   )
                )}
                
                <AnalysisDisplay result={analysisResult} />
                
                <div className="mt-8 text-center print:hidden">
                   <button onClick={startNewAnalysis} className="text-indigo-600 font-medium hover:text-indigo-800 underline">
                     Analyze Another Call
                   </button>
                </div>
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}