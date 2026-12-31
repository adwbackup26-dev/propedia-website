import React, { useId, useMemo } from 'react';
import { drawPanorama, drawScene } from '../utils/cityScenes.js';

/** One of the drawn cities. view is the part to show; light: 'dusk' gives it the teal evening sky. It is decoration, so screen readers skip it. */
export default function CityScene({ scene, view = '0 0 400 500', light, className }) {
  const id = useId().replace(/\W/g, '');
  const html = useMemo(() => ({ __html: scene === 'panorama' ? drawPanorama(id) : drawScene(scene, id, light) }), [scene, id, light]);
  return <svg className={`scene ${className || ''}`} viewBox={view} preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={html}/>;
}
