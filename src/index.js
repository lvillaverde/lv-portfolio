import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

// Old links used hash routing (lvillaverde.com/#/Some-Case). Send them to the real URL.
if (window.location.hash.startsWith('#/')) {
  window.history.replaceState(null, '', window.location.hash.slice(1));
}

// The static pages ship pre-rendered markup for crawlers, kept invisible (see
// public/index.html) so visitors don't see it flash before the app renders.
const rootElement = document.getElementById('root');
rootElement.removeAttribute('data-prerendered');

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
