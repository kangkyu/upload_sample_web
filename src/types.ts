export interface Asset {
  id: number;
  name: string;
  size: number;
  mime_type: string;
  status: 'pending' | 'approved' | 'rejected' | 'uploaded';
  gcs_path: string;
  thumbnail_path?: string;
  preview_path?: string;
  youtube_id?: string;
  created_at: string;
  updated_at: string;
}

export type AssetStatus = Asset['status'];
