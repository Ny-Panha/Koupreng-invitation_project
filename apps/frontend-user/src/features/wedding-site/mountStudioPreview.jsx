import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ThemeProvider from '@/app/providers/ThemeProvider';
import { useLanguageStore } from '@/stores/useLanguageStore';
import WeddingSite from './WeddingSite';

export default function StudioPreviewDocument() {
  const lang = useLanguageStore(state => state.lang);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <BrowserRouter>
          <div className="app-container">
            <Routes>
              <Route path="/templates/:id/preview" element={<WeddingSite />} />
            </Routes>
          </div>
        </BrowserRouter>
      </ThemeProvider>
    </MotionConfig>
  );
}

performance.mark('koupreng:preview-entry');
createRoot(document.getElementById('root')).render(<StudioPreviewDocument />);
