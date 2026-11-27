import {createContext, useContext} from 'react';

// The peer is optional. A missing provider is distinct from a measured zero inset.
export const ZERO_INSETS = {top: 0, right: 0, bottom: 0, left: 0};
export let SafeAreaProvider = ({children}) => children;
let InsetsContext = createContext(undefined);

try {
  const safeArea = require('react-native-safe-area-context');
  SafeAreaProvider = safeArea.SafeAreaProvider;
  InsetsContext = safeArea.SafeAreaInsetsContext;
} catch (_error) {
  // Keep overlays usable without the optional native peer.
}

export function useOverlayInsets() {
  return useContext(InsetsContext);
}
