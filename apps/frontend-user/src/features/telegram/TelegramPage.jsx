import MiniApp from './MiniApp';
import { useLanguageStore } from '../../stores/useLanguageStore';
export default function TelegramPage() {
  const setLang = useLanguageStore(state => state.setLang);
  return <MiniApp context="USER" onLocale={setLang} />;
}
