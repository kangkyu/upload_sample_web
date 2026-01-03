import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadFile } from '../api';

export function Upload() {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleUpload = async (file: File) => {
    setError(null);
    setUploading(true);

    try {
      await uploadFile(file);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleUpload(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      handleUpload(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  return (
    <div className="max-w-xl mx-auto">
      <button
        onClick={() => navigate('/')}
        className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors mb-4"
      >
        &larr; Back to List
      </button>

      <h1 className="text-2xl font-bold text-gray-800 mb-6">Upload Media</h1>

      <div
        className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors bg-white ${
          dragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-500 hover:bg-blue-50'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
      >
        {uploading ? (
          <p className="text-gray-600">Uploading...</p>
        ) : (
          <>
            <p className="text-gray-600 mb-2">Drag & drop a video or audio file here</p>
            <p className="text-gray-500">or click to select</p>
          </>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*,audio/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {error && (
        <p className="text-red-700 bg-red-100 px-4 py-3 rounded mt-4">{error}</p>
      )}

      <p className="mt-4 text-sm text-gray-500 text-center">
        Supported: MP4, MOV, AVI, MKV, WebM, MP3, WAV, AAC, FLAC, M4A
      </p>
    </div>
  );
}
