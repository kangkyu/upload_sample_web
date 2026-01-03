import { useEffect } from 'react';
import type { Asset } from '../types';
import { getEventsUrl, type AssetEvent } from '../api';

export function useAssetEvents(
  assetId: number | undefined,
  onAssetUpdate: (asset: Asset) => void
) {
  useEffect(() => {
    if (!assetId) return;

    const eventSource = new EventSource(getEventsUrl());

    eventSource.onmessage = (event) => {
      try {
        const data: AssetEvent = JSON.parse(event.data);
        if (data.type === 'asset_updated' && data.asset.id === assetId) {
          onAssetUpdate(data.asset);
        }
      } catch (err) {
        console.error('Failed to parse SSE event:', err);
      }
    };

    eventSource.onerror = () => {
      // Reconnect handled automatically by EventSource
      console.log('SSE connection error, will reconnect...');
    };

    return () => {
      eventSource.close();
    };
  }, [assetId, onAssetUpdate]);
}
