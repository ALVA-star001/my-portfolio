import React from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';

/**
 * render 函数：服务端/预渲染环境下的主入口函数。
 * 由 scripts/prerender.ts 调用。
 */
export function render() {
  const html = renderToString(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );

  return { html };
}