
import React from 'react';
import type { AccuracyReport, FormattedSong } from '../types';
import { AccuracyIcon, ExternalLinkIcon, ApplyIcon } from './icons';

interface AccuracyReportPanelProps {
  report: AccuracyReport;
  onClose: () => void;
  onApply: (correctedSong: FormattedSong) => void;
}

export const AccuracyReportPanel: React.FC<AccuracyReportPanelProps> = ({ report, onClose, onApply }) => {
  return (
    <div 
      className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div 
        className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <header className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <AccuracyIcon className="w-6 h-6 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Accuracy Report</h2>
          </div>
          <button onClick={onClose} className="text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white">&times;</button>
        </header>
        
        <div className="p-6 overflow-y-auto">
          <div className="prose dark:prose-invert prose-p:text-gray-600 prose-p:dark:text-gray-300 prose-headings:text-gray-800 prose-headings:dark:text-white mb-6">
            <h3 className="text-sm uppercase tracking-wider text-gray-500 dark:text-gray-400">AI Feedback</h3>
            <p className="text-gray-700 dark:text-gray-200 whitespace-pre-wrap">{report.feedback}</p>
          </div>

          {report.sources && report.sources.length > 0 && (
            <div>
              <h3 className="text-sm uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">Sources Found</h3>
              <ul className="space-y-2">
                {report.sources.map((source, index) => (
                  <li key={index}>
                    <a
                      href={source.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 dark:hover:text-cyan-300 hover:underline transition-colors group"
                    >
                      <span className="truncate flex-1">{source.title || new URL(source.uri).hostname}</span>
                      <ExternalLinkIcon className="w-4 h-4 text-gray-400 dark:text-gray-500 group-hover:text-cyan-500 dark:group-hover:text-cyan-300 transition-colors flex-shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        
        <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-4">
          <button 
            onClick={onClose}
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-white font-semibold py-2 px-4 rounded-md transition-colors"
          >
            Dismiss
          </button>
          {report.correctedSong && (
            <button
              onClick={() => onApply(report.correctedSong!)}
              className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 px-4 rounded-md transition-all duration-200 flex items-center gap-2 transform hover:scale-105"
            >
              <ApplyIcon className="w-5 h-5 flex-shrink-0" />
              Apply Corrections
            </button>
          )}
        </footer>
      </div>
    </div>
  );
};
