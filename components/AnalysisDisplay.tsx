import React from 'react';
import { BPOAnalysis } from '../types';

interface AnalysisDisplayProps {
  result: BPOAnalysis;
}

const AnalysisDisplay: React.FC<AnalysisDisplayProps> = ({ result }) => {
  const getScoreColor = (score: number) => {
    if (score >= 4.5) return "text-green-600";
    if (score >= 3.0) return "text-yellow-600";
    return "text-red-600";
  };

  const getSentimentBadge = (sentiment: string) => {
    switch(sentiment?.toLowerCase()) {
      case 'positive': return 'bg-green-100 text-green-800 border-green-200';
      case 'negative': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Helper to render progress bar for sub-scores
  const SubScoreBar = ({ label, score }: { label: string, score: number }) => (
    <div className="mb-3">
      <div className="flex justify-between text-xs font-semibold text-gray-600 mb-1">
        <span>{label}</span>
        <span>{score.toFixed(1)}/5</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2.5">
        <div 
          className={`h-2.5 rounded-full transition-all duration-500 ${score >= 4 ? 'bg-green-500' : score >= 3 ? 'bg-yellow-400' : 'bg-red-500'}`}
          style={{ width: `${(score / 5) * 100}%` }}
        ></div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 mt-8 p-6 bg-white rounded-2xl shadow-xl border border-indigo-50 animation-fade-in print:shadow-none print:border-none">
      
      {/* Header with Actions */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-indigo-800 flex items-center gap-2">
            <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Evaluation Report
          </h2>
          <div className="flex gap-2 mt-2">
             <span className={`px-2.5 py-0.5 rounded-md text-xs font-medium border ${getSentimentBadge(result.sentiment)}`}>
               {result.sentiment} Sentiment
             </span>
             <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
               {result.callCategory}
             </span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Overall Score</div>
            <div className={`text-3xl font-black ${getScoreColor(result.qualityScore)}`}>
              {result.qualityScore.toFixed(1)}
            </div>
          </div>
          <button 
            onClick={handlePrint}
            className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors print:hidden"
            title="Print Report"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
          </button>
        </div>
      </div>

      <hr className="border-gray-100" />

      {/* Summary & Sub-scores */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
          <h3 className="text-xs font-bold text-indigo-900 uppercase tracking-wide mb-2">Executive Summary</h3>
          <p className="text-sm text-gray-700 leading-relaxed">{result.summary}</p>
        </div>
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
          <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide mb-3">Performance Breakdown</h3>
          {result.subScores ? (
            <>
              <SubScoreBar label="Empathy & Soft Skills" score={result.subScores.empathy} />
              <SubScoreBar label="Compliance & Script" score={result.subScores.compliance} />
              <SubScoreBar label="Issue Resolution" score={result.subScores.resolution} />
            </>
          ) : (
            <p className="text-xs text-gray-400 italic">Detailed sub-scores not available for this report.</p>
          )}
        </div>
      </div>

      {/* Next Action & Coaching */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm print:border print:shadow-none">
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            Recommended Action
          </h3>
          <p className="p-3 bg-blue-50 text-blue-800 font-medium rounded-lg border border-blue-100 text-sm">
            {result.suggestedNextAction}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm print:border print:shadow-none">
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500"></span>
            Coaching Opportunities
          </h3>
          <ul className="space-y-2">
            {result.coachingPoints.map((point, index) => (
              <li key={index} className="flex items-start gap-2 text-sm text-gray-700 bg-red-50/50 p-2 rounded border border-red-50">
                <span className="text-red-500 mt-0.5">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Transcript */}
      <div className="pt-2 break-inside-avoid">
        <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3">Transcript</h3>
        <div className="text-xs sm:text-sm bg-gray-50 p-5 rounded-xl border border-gray-200 max-h-96 overflow-y-auto whitespace-pre-wrap font-mono text-gray-600 shadow-inner print:max-h-none print:overflow-visible">
          {result.transcript}
        </div>
      </div>
    </div>
  );
};

export default AnalysisDisplay;