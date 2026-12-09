import { h } from 'preact';
import { useRef, useState, useEffect, useCallback } from 'preact/hooks';
import clsx from 'clsx';
import cssSize from 'src/utils/css-size';
import style from './index.module.css';
import Img from 'src/components/ui/img';

const ImageLayer = ({ key, scale, item }) => (<Img
  placeholder={false}
  class='atrament-layer'
  key={key}
  src={item.src}
  onClick={item.onclick}
  alt={item.attrs?.alt || ''}
  style={{
    position: 'absolute',
    left: cssSize((item.attrs?.x || 0) * scale),
    top: cssSize((item.attrs?.y || 0) * scale),
    width: item.width ? cssSize(item.width * scale) : 'auto',
    height: item.height ? cssSize(item.height * scale) : 'auto',
    cursor: item.onclick ? 'pointer' : 'auto'
  }}
/>);

const AreaLayer = ({ key, scale, item }) => (<div
  class='atrament-layer-area'
  key={key}
  onClick={item.onclick}
  style={{
    position: 'absolute',
    left: cssSize((item.attrs.x || 0) * scale),
    top: cssSize((item.attrs.y || 0) * scale),
    width: cssSize((item.attrs.width || (item.attrs.x1 - item.attrs.x)) * scale),
    height: cssSize((item.attrs.height || (item.attrs.y1 - item.attrs.y)) * scale),
    cursor: item.onclick ? 'pointer' : 'auto'
  }}
/>);

const LayeredImage = ({ layers = [], areas=[], options = {} }) => {
  const containerRef = useRef(null);
  const [layout, setLayout] = useState(null);

  const overlays = [ ...layers.sort(((a, b) => a.index - b.index)) ];
  const background = overlays.shift();
  const overlayAreas = [ ...areas.sort(((a, b) => a.index - b.index)) ];

  const update = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    const scale = Math.min(
      cw / background.width,
      ch / background.height
    );
    const renderWidth = background.width * scale;
    const renderHeight = background.height * scale;
    const offsetX = (cw - renderWidth) / 2;
    const offsetY = (ch - renderHeight) / 2;

    setLayout({
      scale,
      renderWidth,
      renderHeight,
      offsetX,
      offsetY
    });
  }, [ background ]);

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [ update ]);

  return (
    <div
      class={clsx(style.imagebox, 'atrament-layer-container', options.class)}
      style={{
        'margin-left': cssSize(options['leftmargin']) || 'none',
        'margin-right': cssSize(options['rightmargin']) || 'none'
      }}
      ref={containerRef}
    >
      <Img
        src={background.src}
        class={clsx(style.background, 'atrament-layer-backround')}
        alt={background.attrs?.alt || ''}
        style={{
          width: cssSize(options.width) || 'auto'
        }}
      />
      {layout && (
        <div
          class={style.layer_wrapper}
          style={{
            left: cssSize(layout.offsetX),
            top: cssSize(layout.offsetY),
            width: cssSize(layout.renderWidth),
            height: cssSize(layout.renderHeight)
          }}
        >
          {overlays.map((o, k) => <ImageLayer key={k} item={o} scale={layout.scale} />)}
          {overlayAreas.map((o, k) => <AreaLayer key={k} item={o} scale={layout.scale} />)}
        </div>
      )}
    </div>
  );
};

export default LayeredImage;
