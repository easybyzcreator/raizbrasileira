import React, { useState, useEffect } from 'react';
import Menu from './components/Menu';
import Admin from './components/Admin';

export default function App() {
  const [view, setView] = useState<'menu' | 'admin'>('menu');

  useEffect(() => {
    // Simple routing based on URL hash or path
    const path = window.location.pathname;
    if (path === '/admin') {
      setView('admin');
    } else {
      setView('menu');
    }
  }, []);

  return (
    <div className="min-h-screen">
      {view === 'menu' ? <Menu /> : <Admin />}
    </div>
  );
}
