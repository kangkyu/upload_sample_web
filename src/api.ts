import type { Asset, AssetStatus } from './types';

const API_BASE = 'http://localhost:8080';

export async function uploadFile(file: File): Promise<Asset> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || 'Upload failed');
  }

  return response.json();
}

export async function listAssets(status?: AssetStatus): Promise<Asset[]> {
  const url = status
    ? `${API_BASE}/api/assets?status=${status}`
    : `${API_BASE}/api/assets`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch assets');
  }

  return response.json();
}

export async function getAsset(id: number): Promise<Asset> {
  const response = await fetch(`${API_BASE}/api/assets/${id}`);
  if (!response.ok) {
    throw new Error('Asset not found');
  }

  return response.json();
}

export async function updateAssetStatus(id: number, status: AssetStatus): Promise<Asset> {
  const response = await fetch(`${API_BASE}/api/assets/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    throw new Error('Failed to update asset');
  }

  return response.json();
}

export async function deleteAsset(id: number): Promise<void> {
  const response = await fetch(`${API_BASE}/api/assets/${id}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error('Failed to delete asset');
  }
}

export function getStreamUrl(id: number): string {
  return `${API_BASE}/api/assets/${id}/stream`;
}

export function getThumbnailUrl(id: number): string {
  return `${API_BASE}/api/assets/${id}/thumbnail`;
}

export function getPreviewUrl(id: number): string {
  return `${API_BASE}/api/assets/${id}/preview`;
}

// YouTube API

export async function getYouTubeStatus(): Promise<{ connected: boolean }> {
  const response = await fetch(`${API_BASE}/api/auth/youtube/status`);
  if (!response.ok) {
    throw new Error('Failed to get YouTube status');
  }
  return response.json();
}

export function getYouTubeAuthUrl(): string {
  return `${API_BASE}/api/auth/youtube`;
}

export interface YouTubeUploadResponse {
  youtube_video: {
    id: number;
    asset_id: number;
    youtube_id: string;
    title: string;
    privacy_status: string;
    created_at: string;
  };
  asset: Asset;
}

export async function uploadToYouTube(
  id: number,
  title?: string,
  description?: string
): Promise<YouTubeUploadResponse> {
  const response = await fetch(`${API_BASE}/api/assets/${id}/youtube`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title, description }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || 'Failed to upload to YouTube');
  }

  return response.json();
}

// SSE for real-time updates

export interface AssetEvent {
  type: 'asset_updated';
  asset: Asset;
}

export function getEventsUrl(): string {
  return `${API_BASE}/api/events`;
}
