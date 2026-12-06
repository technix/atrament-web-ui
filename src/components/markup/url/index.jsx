import { h } from 'preact';
import clsx from 'clsx';

import catchClick from 'src/utils/catch-click';
// [url=URL]Text[/url]

const allowedProtocols = ['http:', 'https:', 'mailto:'];

const isSafeUrl = (href) => {
  try {
    return allowedProtocols.includes(new URL(`${href}`, 'https://check.relative.url.invalid/').protocol);
  } catch (e) { // eslint-disable-line no-unused-vars
    return false;
  }
};

export default {
  tag: 'url',
  component: ({ options, children }) => {
    const href = options.href || options.DEFAULT;
    const linkClass = clsx('atrament-tag-url', options.class);
    if (!isSafeUrl(href)) {
      return (<span class={linkClass}>{children}</span>);
    }
    return (<a href={href} class={linkClass} target="_blank" rel="noreferrer" onClick={catchClick}>{children}</a>);
  }
}
