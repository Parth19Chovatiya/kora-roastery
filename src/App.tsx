import { ChaverseExperience } from './components/ChaverseExperience.tsx';
import { KoraStoreProvider } from './store/koraStore.tsx';

export function App() {
  return (
    <KoraStoreProvider>
      <ChaverseExperience />
    </KoraStoreProvider>
  );
}

export default App;
