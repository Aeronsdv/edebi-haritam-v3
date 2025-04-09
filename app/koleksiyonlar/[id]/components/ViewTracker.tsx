'use client';

import { useEffect } from 'react';

interface ViewTrackerProps {
  collectionId: string;
}

export default function ViewTracker({ collectionId }: ViewTrackerProps) {
  useEffect(() => {
    // Record the view when component mounts (only once)
    const recordView = async () => {
      try {
        await fetch(`/api/collections/${collectionId}/view`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });
      } catch (error) {
        console.error('Failed to record view:', error);
      }
    };

    recordView();
  }, [collectionId]);

  // This component doesn't render anything
  return null;
} 