import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';

// Start fetching the 3D invitation chunk immediately on the landing route
const p = location.pathname;
if (!p.startsWith('/camera') && !p.startsWith('/live') && !p.startsWith('/admin') && sessionStorage.getItem('inv') !== '1') {
  import('./Invitation.jsx');
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
