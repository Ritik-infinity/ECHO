import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Landing } from './pages/Landing'

const Root = () => {
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    
    // Also listen to custom events if needed
    const proxyPushState = window.history.pushState;
    window.history.pushState = function(...args) {
      proxyPushState.apply(this, args);
      handlePopState();
    };

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.history.pushState = proxyPushState;
    };
  }, []);

  if (path === '/' || path === '') {
    return <Landing />;
  }

  return <App />;
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
