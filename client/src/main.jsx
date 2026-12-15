import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { LanguageProvider, useLanguage } from './i18n';
import './index.css';

function AppRoot() {
  const { lang } = useLanguage();
  return <App key={lang} />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <AppRoot />
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>
);
