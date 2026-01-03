import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Asset } from '../types';
import {
  getAsset,
  updateAssetStatus,
  deleteAsset,
  getStreamUrl,
  getYouTubeStatus,
  getYouTubeAuthUrl,
  uploadToYouTube,
} from '../api';

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
}

export function Review() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [youtubeConnected, setYoutubeConnected] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState<string | null>(null);
  const [youtubeStudioUrl, setYoutubeStudioUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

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
      setYoutubeUrl(result.youtube_url);
      setYoutubeStudioUrl(result.youtube_studio_url);
      setAsset(result.asset);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload to YouTube');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return <div className="review-page"><p>Loading...</p></div>;
  }

  if (error || !asset) {
    return (
      <div className="review-page">
        <p className="error">{error || 'Asset not found'}</p>
        <button onClick={() => navigate('/')} className="btn">
          Back to List
        </button>
      </div>
    );
  }

  const isVideo = asset.mime_type.startsWith('video/');
  const isAudio = asset.mime_type.startsWith('audio/');

  return (
    <div className="review-page">
      <button onClick={() => navigate('/')} className="btn btn-back">
        &larr; Back to List
      </button>

      <h1>{asset.name}</h1>

      <div className="media-player">
        {isVideo && (
          <video controls width="100%">
            <source src={getStreamUrl(asset.id)} type={asset.mime_type} />
            Your browser does not support video playback.
          </video>
        )}
        {isAudio && (
          <audio controls style={{ width: '100%' }}>
            <source src={getStreamUrl(asset.id)} type={asset.mime_type} />
            Your browser does not support audio playback.
          </audio>
        )}
      </div>

      <div className="asset-details">
        <p><strong>Size:</strong> {formatSize(asset.size)}</p>
        <p><strong>Type:</strong> {asset.mime_type}</p>
        <p>
          <strong>Status:</strong>{' '}
          <span className={`status status-${asset.status}`}>{asset.status}</span>
        </p>
        <p><strong>Created:</strong> {new Date(asset.created_at).toLocaleString()}</p>
        <p><strong>Updated:</strong> {new Date(asset.updated_at).toLocaleString()}</p>
      </div>

      {error && <p className="error">{error}</p>}

      {youtubeUrl && (
        <div className="success">
          <p>
            Uploaded to YouTube:{' '}
            <a href={youtubeUrl} target="_blank" rel="noopener noreferrer">
              View Video
            </a>
          </p>
          {youtubeStudioUrl && (
            <p>
              <a href={youtubeStudioUrl} target="_blank" rel="noopener noreferrer">
                Edit in YouTube Studio
              </a>
            </p>
          )}
        </div>
      )}

      <div className="review-actions">
        {asset.status === 'pending' && (
          <>
            <button
              onClick={handleApprove}
              disabled={updating}
              className="btn btn-approve"
            >
              {updating ? 'Updating...' : 'Approve'}
            </button>
            <button
              onClick={handleReject}
              disabled={updating}
              className="btn btn-reject"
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
              className="btn btn-youtube"
            >
              {uploading ? 'Uploading...' : 'Upload to YouTube'}
            </button>
          ) : (
            <a href={getYouTubeAuthUrl()} className="btn btn-youtube">
              Connect YouTube
            </a>
          )
        )}

        <button
          onClick={handleDelete}
          disabled={updating || uploading}
          className="btn btn-delete"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
