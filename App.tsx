// 앱 진입점: 지금은 준비 단계 시험 화면만 띄운다.
import { StatusBar } from 'expo-status-bar';
import RiskTestScreen from './src/prototype/RiskTestScreen';

export default function App() {
  return (
    <>
      <RiskTestScreen />
      <StatusBar style="dark" />
    </>
  );
}
