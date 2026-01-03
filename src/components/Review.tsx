import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Asset, AssetStatus } from '../types';
import {
  getAsset,
  updateAssetStatus,
  deleteAsset,
  getStreamUrl,
  getPreviewUrl,
  getYouTubeStatus,
  getYouTubeAuthUrl,
  uploadToYouTube,
} from '../api';
import { useAssetEvents } from '../hooks/useAssetEvents';

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
}

const STATUS_COLORS: Record<AssetStatus, string> = {
  pending: 'bg-yellow-400 text-gray-800',
  approved: 'bg-green-600 text-white',
  rejected: 'bg-red-600 text-white',
  uploaded: 'bg-cyan-600 text-white',
};

export function Review() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [youtubeConnected, setYoutubeConnected] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleAssetUpdate = useCallback((updatedAsset: Asset) => {
    setAsset(updatedAsset);
  }, []);

  useAssetEvents(asset?.id, handleAssetUpdate);

  useEffect(() => {
    if (id) {
      loadAsset(parseInt(id));
      checkYouTubeStatus();
    }
  }, [id]);

  const loadAsset = async (assetId: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAsset(assetId);
      setAsset(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load asset');
    } finally {
      setLoading(false);
    }
  };

  const checkYouTubeStatus = async () => {
    try {
      const status = await getYouTubeStatus();
      setYoutubeConnected(status.connected);
    } catch {
      setYoutubeConnected(false);
    }
  };

  const handleApprove = async () => {
    if (!asset) return;
    setUpdating(true);
    try {
      const updated = await updateAssetStatus(asset.id, 'approved');
      setAsset(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve');
    } finally {
      setUpdating(false);
    }
  };

  const handleReject = async () => {
    if (!asset) return;
    setUpdating(true);
    try {
      const updated = await updateAssetStatus(asset.id, 'rejected');
      setAsset(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!asset) return;
    if (!confirm('Are you sure you want to delete this asset?')) return;
    setUpdating(true);
    try {
      await deleteAsset(asset.id);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
      setUpdating(false);
    }
  };

  const handleYouTubeUpload = async () => {
    if (!asset) return;
    setUploading(true);
    setError(null);
    try {
      const result = await uploadToYouTube(asset.id);
      setAsset(result.asset);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload to YouTube');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto">
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  if (error || !asset) {
    return (
      <div className="max-w-3xl mx-auto">
        <p className="text-red-700 bg-red-100 px-4 py-3 rounded mb-4">
          {error || 'Asset not found'}
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
        >
          Back to List
        </button>
      </div>
    );
  }

  const isVideo = asset.mime_type.startsWith('video/');
  const isAudio = asset.mime_type.startsWith('audio/');

  return (
    <div className="max-w-3xl mx-auto">
      <button
        onClick={() => navigate('/')}
        className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors mb-4"
      >
        &larr; Back to List
      </button>

      <h1 className="text-2xl font-bold text-gray-800 mb-4">{asset.name}</h1>

      <div className="bg-black rounded-lg overflow-hidden mb-6">
        {isVideo && (
          <video
            key={asset.preview_path ? 'preview' : 'stream'}
            controls
            className="w-full block"
          >
            <source
              src={asset.preview_path ? getPreviewUrl(asset.id) : getStreamUrl(asset.id)}
              type={asset.preview_path ? 'video/mp4' : asset.mime_type}
            />
            Your browser does not support video playback.
          </video>
        )}
        {isAudio && (
          <audio controls className="w-full block">
            <source src={getStreamUrl(asset.id)} type={asset.mime_type} />
            Your browser does not support audio playback.
          </audio>
        )}
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm mb-6">
        <p className="my-2">
          <span className="font-semibold">Size:</span> {formatSize(asset.size)}
        </p>
        <p className="my-2">
          <span className="font-semibold">Type:</span> {asset.mime_type}
        </p>
        <p className="my-2">
          <span className="font-semibold">Status:</span>{' '}
          <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${STATUS_COLORS[asset.status]}`}>
            {asset.status}
          </span>
        </p>
        <p className="my-2">
          <span className="font-semibold">Created:</span> {new Date(asset.created_at).toLocaleString()}
        </p>
        <p className="my-2">
          <span className="font-semibold">Updated:</span> {new Date(asset.updated_at).toLocaleString()}
        </p>
      </div>

      {error && (
        <p className="text-red-700 bg-red-100 px-4 py-3 rounded mb-4">{error}</p>
      )}

      {asset.youtube_id && (
        <div className="text-green-800 bg-green-100 px-4 py-3 rounded mb-4">
          <p className="my-1">
            <a
              href={`https://www.youtube.com/watch?v=${asset.youtube_id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline"
            >
              View on YouTube
            </a>
          </p>
          <p className="my-1">
            <a
              href={`https://studio.youtube.com/video/${asset.youtube_id}/edit`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium underline"
            >
              Edit in YouTube Studio
            </a>
          </p>
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        {asset.status === 'pending' && (
          <>
            <button
              onClick={handleApprove}
              disabled={updating}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {updating ? 'Updating...' : 'Approve'}
            </button>
            <button
              onClick={handleReject}
              disabled={updating}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {updating ? 'Updating...' : 'Reject'}
            </button>
          </>
        )}

        {asset.status === 'approved' && (
          youtubeConnected ? (
            <button
              onClick={handleYouTubeUpload}
              disabled={uploading}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {uploading ? 'Uploading...' : 'Upload to YouTube'}
            </button>
          ) : (
            <a
              href={getYouTubeAuthUrl()}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors inline-block"
            >
              Connect YouTube
            </a>
          )
        )}

        <button
          onClick={handleDelete}
          disabled={updating || uploading}
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
