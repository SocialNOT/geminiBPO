import React, { useCallback } from 'react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
  disabled: boolean;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, selectedFile, disabled }) => {
  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  }, [onFileSelect]);

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Select Audio File (MP3, WAV, M4A)
      </label>
      <div className="relative">
        <input
          type="file"
          accept="audio/*"
          onChange={handleFileChange}
          disabled={disabled}
          className="block w-full text-sm text-gray-500
            file:mr-4 file:py-3 file:px-6
            file:rounded-full file:border-0
            file:text-sm file:font-semibold
            file:bg-indigo-50 file:text-indigo-700
            hover:file:bg-indigo-100
            cursor-pointer
            disabled:opacity-50 disabled:cursor-not-allowed
            border border-gray-300 rounded-xl
            bg-white"
        />
      </div>
      {selectedFile && (
        <p className="mt-2 text-sm text-indigo-600 font-medium flex items-center">
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
          Ready to analyze: {selectedFile.name}
        </p>
      )}
    </div>
  );
};

export default FileUpload;
