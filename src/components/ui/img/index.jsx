import { h } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import { useTranslator } from '@eo-locale/preact';
import { useAtramentState } from 'src/atrament/hooks';
import clsx from 'clsx';
import style from './index.module.css';

function Img({ src, alt = '', placeholder = true, class: className, ...rest }) {
  const { metadata } = useAtramentState(['metadata']);
  const translator = useTranslator();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [ src ]);

  const onError = () => {
    console.warn(`Atrament: failed to load image "${src}"`);
    setFailed(true);
  };

  if (!failed) {
    return <img {...rest} src={src} alt={alt} class={className} onError={onError} />;
  }
  if (!placeholder) return null;
  const fallbackText = translator.translate('main.image-load-error');
  return (
    <span
      role='img'
      aria-label={alt ? `${fallbackText}: ${alt}` : fallbackText}
      class={clsx(style.placeholder, 'atrament-image-error', className)}
      style={rest.style}
      data-state='error'
    >
      <span class={style.warning}>✕</span> {alt || fallbackText}{metadata.debug && `: ${src}`}
    </span>
  );
};

export default Img;
