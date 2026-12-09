import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import TelegramPage from './features/telegram/TelegramPage';
createRoot(document.getElementById('root')).render(<StrictMode><TelegramPage /></StrictMode>);
