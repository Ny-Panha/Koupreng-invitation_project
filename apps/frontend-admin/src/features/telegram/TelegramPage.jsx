import MiniApp from './MiniApp';
import { useAdminLanguage } from '../../app/providers';
export default function TelegramPage() {
  const { setLang } = useAdminLanguage();
  return <MiniApp context="ADMIN" onLocale={setLang} />;
}
