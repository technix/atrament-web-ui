import { h } from 'preact';
import { STRICT_MODE } from 'src/constants';

// [css class=classname style="style applied"]text with CSS class and style applied[/css]

export default {
  tag: 'css',
  component: ({ options, children }) => <span class={options.class} style={STRICT_MODE ? undefined : options.style}>{children}</span>
}
