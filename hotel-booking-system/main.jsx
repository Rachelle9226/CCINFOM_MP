import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './style.css';

// put the React app inside the root div
createRoot(document.getElementById('root')).render(<App />);
