import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Asset, AssetStatus } from '../types';
import { listAssets } from '../api';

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

export function AssetList() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<AssetStatus | ''>('');

  useEffect(() => {
    loadAssets();
  }, [filter]);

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
    <div className="asset-list-page">
      <div className="header">
        <h1>Media Assets</h1>
        <Link to="/upload" className="btn btn-primary">
          Upload New
        </Link>
      </div>

      <div className="filters">
        <label>Filter by status:</label>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as AssetStatus | '')}
        >
          <option value="">All</option>
          <option value="pending">Pending Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="uploaded">Uploaded to YouTube</option>
        </select>
      </div>

      {loading && <p>Loading...</p>}
      {error && <p className="error">{error}</p>}

      {!loading && assets.length === 0 && (
        <p className="empty">No assets found</p>
      )}

      {!loading && assets.length > 0 && (
        <table className="asset-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Size</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((asset) => (
              <tr key={asset.id}>
                <td>{asset.name}</td>
                <td>{formatSize(asset.size)}</td>
                <td>
                  <span className={`status status-${asset.status}`}>
                    {STATUS_LABELS[asset.status]}
                  </span>
                </td>
                <td>{formatDate(asset.created_at)}</td>
                <td>
                  <Link to={`/review/${asset.id}`} className="btn btn-small">
                    Review
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
