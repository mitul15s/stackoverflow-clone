import { useState, useEffect } from 'react';

/**
 * Custom hook to handle client-side time display
 * Prevents hydration mismatch by only showing time after client-side hydration
 */
export const useClientTime = (updateInterval: number = 60000) => {
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // Set initial time and client flag
    setCurrentTime(new Date());
    setIsClient(true);

    // Set up interval to update time
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, updateInterval);

    return () => clearInterval(interval);
  }, [updateInterval]);

  return {
    currentTime,
    isClient,
    formattedTime: isClient && currentTime 
      ? currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '--:--'
  };
};
