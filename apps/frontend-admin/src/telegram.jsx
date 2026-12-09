import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminLanguageProvider } from './app/providers/AdminLanguageProvider';
import TelegramPage from './features/telegram/TelegramPage';
createRoot(document.getElementById('root')).render(<StrictMode><AdminLanguageProvider><TelegramPage /></AdminLanguageProvider></StrictMode>);
