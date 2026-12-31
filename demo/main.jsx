import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from '../src/flow/App.jsx';
import '../src/styles/tokens.css';
import '../src/flow/flow.css';
import './demo.css';

// Made-up phone numbers, emails and addresses must not open a real call, message or map
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || a.getAttribute('href').startsWith('/') || a.hasAttribute('download')) return;
  e.preventDefault();
  const h = a.getAttribute('href');
  window.dispatchEvent(new CustomEvent('demo-say', { detail: /^tel:/.test(h) ? 'Your phone would call them now.' : /^sms:|wa\.me/.test(h) ? 'A message to them would open now.' : /^mailto:/.test(h) ? 'An email to them would open now.' : /maps/.test(h) ? 'The map would open here now.' : 'This would open the home on your website.' }));
}, true);

ReactDOM.createRoot(document.getElementById('root')).render(<BrowserRouter basename="/instantflowdemo"><App /></BrowserRouter>);
