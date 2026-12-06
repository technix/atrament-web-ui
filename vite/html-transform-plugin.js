import ejs from 'ejs';

export function htmlTransform(vars) {
  return {
    name: 'html-transform',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => ejs.render(html, vars)
    }
  }
}
