// 앱 진입점: 폰을 띄운다.
import { StatusBar } from 'expo-status-bar';
import Phone from './src/phone/Phone';

export default function App() {
  return (
    <>
      <Phone />
      <StatusBar style="dark" />
    </>
  );
}
