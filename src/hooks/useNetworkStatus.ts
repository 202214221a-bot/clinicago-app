import { useEffect, useState } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

export interface NetworkStatus {
  isConnected: boolean;
  isOffline: boolean;
}

function evaluateConnection(state: NetInfoState): boolean {
  if (state.isConnected === false) {
    return false;
  }
  if (state.isInternetReachable === false) {
    return false;
  }
  return true;
}

/**
 * Monitorea en tiempo real el estado de conectividad del dispositivo.
 */
export function useNetworkStatus(): NetworkStatus {
  const [isConnected, setIsConnected] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    NetInfo.fetch()
      .then((initialState) => {
        if (isMounted) {
          setIsConnected(evaluateConnection(initialState));
        }
      })
      .catch(() => {
        // Mantener estado optimista si el entorno no soporta NetInfo nativo
      });

    const unsubscribe = NetInfo.addEventListener((nextState) => {
      if (isMounted) {
        setIsConnected(evaluateConnection(nextState));
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  return {
    isConnected,
    isOffline: !isConnected,
  };
}
