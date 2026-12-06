import { STRICT_MODE } from 'src/constants';

const cssUrl = (url) => `url("${`${url}`.replace(/[\\"]/g, '\\$&').replace(/[\n\r\f]/g, '')}")`;

export const setBackground = (elementRef, background, getAssetPath) => {
  let bg = 'none';
  if (background) {
    const cssBackground = background.match(/CSS\((.+?)\)/i);
    if (cssBackground) {
      if (!STRICT_MODE) {
        bg = cssBackground[1];
      }
    } else {
      bg = `${cssUrl(getAssetPath(background))} center center / cover no-repeat`;
    }
  }
  elementRef.style.background = bg;
};
