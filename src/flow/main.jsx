import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import '../styles/tokens.css';
import './flow.css';

ReactDOM.createRoot(document.getElementById('root')).render(<BrowserRouter basename="/instantflow"><App /></BrowserRouter>);
