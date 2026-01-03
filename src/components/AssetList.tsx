import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Asset, AssetStatus } from '../types';
import { listAssets, getThumbnailUrl } from '../api';

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString();
}

const STATUS_LABELS: Record<AssetStatus, string> = {
  pending: 'Pending Review',
  approved: 'Approved',
  rejected: 'Rejected',
  uploaded: 'Uploaded to YouTube',
};

const STATUS_COLORS: Record<AssetStatus, string> = {
  pending: 'bg-yellow-400 text-gray-800',
  approved: 'bg-green-600 text-white',
  rejected: 'bg-red-600 text-white',
  uploaded: 'bg-cyan-600 text-white',
};

export function AssetList() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<AssetStatus | ''>('');
  const [didRefreshForThumbs, setDidRefreshForThumbs] = useState(false);

  useEffect(() => {
    loadAssets();
    setDidRefreshForThumbs(false);
  }, [filter]);

  // Refresh once after 3 seconds if there are videos without thumbnails
  useEffect(() => {
    if (didRefreshForThumbs) return;
    const hasVideoWithoutThumb = assets.some(
      (a) => a.mime_type.startsWith('video/') && !a.thumbnail_path
    );
    if (!hasVideoWithoutThumb) return;

    const timeout = setTimeout(() => {
      setDidRefreshForThumbs(true);
      loadAssets();
    }, 3000);

    return () => clearTimeout(timeout);
  }, [assets, didRefreshForThumbs]);

  const loadAssets = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAssets(filter || undefined);
      setAssets(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load assets');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Media Assets</h1>
        <Link
          to="/upload"
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          Upload New
        </Link>
      </div>

      <div className="mb-4">
        <label className="mr-2 text-gray-700">Filter by status:</label>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as AssetStatus | '')}
          className="px-3 py-2 border border-gray-300 rounded text-sm"
        >
          <option value="">All</option>
          <option value="pending">Pending Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="uploaded">Uploaded to YouTube</option>
        </select>
      </div>

      {loading && <p className="text-gray-600">Loading...</p>}
      {error && (
        <p className="text-red-700 bg-red-100 px-4 py-3 rounded mb-4">{error}</p>
      )}

      {!loading && assets.length === 0 && (
        <p className="text-center text-gray-500 py-8">No assets found</p>
      )}

      {/* Grid layout - responsive */}
      {!loading && assets.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {assets.map((asset) => (
            <Link
              key={asset.id}
              to={asset.status === 'pending' ? `/review/${asset.id}` : `/assets/${asset.id}`}
              className="block bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              {asset.thumbnail_path ? (
                <img
                  src={getThumbnailUrl(asset.id)}
                  alt=""
                  className="w-full h-32 object-cover"
                />
              ) : (
                <div className="w-full h-32 bg-gray-200 flex items-center justify-center">
                  <span className="text-gray-400">No thumbnail</span>
                </div>
              )}
              <div className="p-3">
                <p className="font-medium text-gray-800 truncate">{asset.name}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[asset.status]}`}>
                    {STATUS_LABELS[asset.status]}
                  </span>
                  <span className="text-xs text-gray-500">{formatSize(asset.size)}</span>
                </div>
                <p className="text-xs text-gray-400 mt-1">{formatDate(asset.created_at)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
