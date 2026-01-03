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

      {!loading && assets.length > 0 && (
        <table className="w-full border-collapse bg-white shadow-sm table-fixed">
          <thead>
            <tr>
              <th className="px-4 py-3 text-left bg-gray-50 font-semibold border-b border-gray-200 w-20"></th>
              <th className="px-4 py-3 text-left bg-gray-50 font-semibold border-b border-gray-200">Name</th>
              <th className="px-4 py-3 text-left bg-gray-50 font-semibold border-b border-gray-200 w-24">Size</th>
              <th className="px-4 py-3 text-left bg-gray-50 font-semibold border-b border-gray-200 w-44">Status</th>
              <th className="px-4 py-3 text-left bg-gray-50 font-semibold border-b border-gray-200 w-48">Created</th>
              <th className="px-4 py-3 text-left bg-gray-50 font-semibold border-b border-gray-200 w-24">Actions</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((asset) => (
              <tr key={asset.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 border-b border-gray-100">
                  <Link to={asset.status === 'pending' ? `/review/${asset.id}` : `/assets/${asset.id}`}>
                    {asset.thumbnail_path ? (
                      <img
                        src={getThumbnailUrl(asset.id)}
                        alt=""
                        className="w-16 h-9 object-cover rounded hover:opacity-80 transition-opacity"
                      />
                    ) : (
                      <div className="w-16 h-9 bg-gray-200 rounded flex items-center justify-center hover:bg-gray-300 transition-colors">
                        <span className="text-gray-400 text-xs">No thumb</span>
                      </div>
                    )}
                  </Link>
                </td>
                <td className="px-4 py-3 border-b border-gray-100 truncate">{asset.name}</td>
                <td className="px-4 py-3 border-b border-gray-100">{formatSize(asset.size)}</td>
                <td className="px-4 py-3 border-b border-gray-100">
                  <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${STATUS_COLORS[asset.status]}`}>
                    {STATUS_LABELS[asset.status]}
                  </span>
                </td>
                <td className="px-4 py-3 border-b border-gray-100 text-sm text-gray-600">
                  {formatDate(asset.created_at)}
                </td>
                <td className="px-4 py-3 border-b border-gray-100">
                  {asset.status === 'pending' ? (
                    <Link
                      to={`/review/${asset.id}`}
                      className="px-3 py-1 bg-yellow-500 text-white text-sm rounded hover:bg-yellow-600 transition-colors"
                    >
                      Review
                    </Link>
                  ) : (
                    <Link
                      to={`/assets/${asset.id}`}
                      className="px-3 py-1 bg-gray-600 text-white text-sm rounded hover:bg-gray-700 transition-colors"
                    >
                      View
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
