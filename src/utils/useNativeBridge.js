import { useEffect, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Network } from '@capacitor/network';

export function useNativeBridge({ hasOpenModal, closeModal, activeTab, setActiveTab, showToast }) {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const lastBackPress = useRef(0);

  // Monitoramento de conexão (Online / Offline)
  useEffect(() => {
    let networkListener;

    Network.getStatus()
      .then((status) => setIsOffline(!status.connected))
      .catch(() => setIsOffline(!navigator.onLine));

    Network.addListener('networkStatusChange', (status) => {
      setIsOffline(!status.connected);
    })
      .then((listener) => {
        networkListener = listener;
      })
      .catch(() => {});

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      if (networkListener) networkListener.remove();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Controle inteligente do botão Voltar físico do Android
  useEffect(() => {
    let backListener;

    CapApp.addListener('backButton', () => {
      if (hasOpenModal) {
        closeModal();
        return;
      }

      if (activeTab !== 'inicio') {
        setActiveTab('inicio');
        return;
      }

      const now = Date.now();
      if (now - lastBackPress.current < 2000) {
        CapApp.exitApp();
      } else {
        lastBackPress.current = now;
        showToast('Toque novamente para sair');
      }
    })
      .then((listener) => {
        backListener = listener;
      })
      .catch(() => {});

    return () => {
      if (backListener) backListener.remove();
    };
  }, [hasOpenModal, closeModal, activeTab, setActiveTab, showToast]);

  return { isOffline };
}