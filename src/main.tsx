import { createRoot } from 'react-dom/client';
import '@fontsource/baloo-chettan-2/400.css';
import '@fontsource/baloo-chettan-2/500.css';
import '@fontsource/baloo-chettan-2/600.css';
import '@fontsource/baloo-chettan-2/700.css';
import './ui/styles.css';
import { App } from './ui/App';
createRoot(document.getElementById('root')!).render(<App />);
