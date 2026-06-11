import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LevelSelect from '@/pages/LevelSelect';
import Game from '@/pages/Game';
import Result from '@/pages/Result';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LevelSelect />} />
        <Route path="/game/:levelId" element={<Game />} />
        <Route path="/result/:levelId" element={<Result />} />
      </Routes>
    </Router>
  );
}
