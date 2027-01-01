// One step back, on every page but the search page. Someone who opened the page straight from a link has nothing to go back to, so it opens `to`.
import React from 'react';
import { useNavigate } from 'react-router-dom';

const fromHere = () => { try { return window.history.length > 1 && new URL(document.referrer).host === window.location.host; } catch { return false; } };

export default function BackButton({ to = '/' }) {
  const navigate = useNavigate();
  return <button type="button" className="go-back" onClick={() => (window.history.state?.idx > 0 || fromHere() ? navigate(-1) : navigate(to))}><span aria-hidden="true">←</span>Back</button>;
}
