import React from 'react';
import ReactDOM from 'react-dom/client';
// 导入应用程序的主入口组件
import App from './App';

/**
 * 获取 HTML 模板中定义的根挂载点。
 * 在 index.html 中，该元素通常写作：<div id="root"><!--app-html--></div>
 */
const rootElement = document.getElementById('root');

// 如果在 DOM 中找不到挂载点，则中断运行并报错
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

/**
 * 逻辑判断：检查 root 元素内是否已经存在渲染好的 HTML 内容。
 * 用于区分生产环境 (SSG/SSR) 和开发环境 (CSR)。
 */
const hasContent = rootElement.hasChildNodes() && 
                   Array.from(rootElement.childNodes).some(node => node.nodeType === Node.ELEMENT_NODE);

if (hasContent) {
  // SSG 模式：注水
  console.log('Hydrating app (SSG mode)...');
  ReactDOM.hydrateRoot(
    rootElement,
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} else {
  // CSR 模式：渲染
  console.log('Rendering app (CSR Dev mode)...');
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}