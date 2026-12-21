import React from 'react';
import { useLocation } from 'react-router-dom';
import PublicApp from './PublicApp';
import InternalApp from './InternalApp';

// Mode pengembangan lokal (VITE_APP_MODE=all): publik di / dan /publik/*, internal di rute lain
export default function FullApp() {
  const location = useLocation();
  const isPublicRoute = location.pathname === '/' || location.pathname.startsWith('/publik');

  if (isPublicRoute) {
    return <PublicApp />;
  }
  return <InternalApp />;
}
