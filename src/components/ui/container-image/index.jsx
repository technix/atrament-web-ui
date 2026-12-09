import { h } from 'preact';
import clsx from 'clsx';
import cssSize from 'src/utils/css-size';
import style from './index.module.css';
import Img from 'src/components/ui/img';

const ContainerImage = ({ src, options = {} }) => (
  <div
    class={clsx(style.imagebox, 'atrament-image-container', options.class)}
    style={{
      'margin-left': cssSize(options['leftmargin']) || 'none',
      'margin-right': cssSize(options['rightmargin']) || 'none'
    }}
  >
    <Img
      src={src}
      style={{
        width: cssSize(options.width) || 'auto'
      }}
      alt={options.alt || ''}
      class={clsx(
        style.image,
        !options.fullsize && style.illustration,
        'atrament-image'
      )}
    />
  </div>
);

export default ContainerImage;
