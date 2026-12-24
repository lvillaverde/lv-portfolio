import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Home from './components/Home';
import StudyCaseDetailNextchange from './components/StudyCaseDetailNextchange';
import StudyCaseDetailEdden from './components/StudyCaseDetailEdden';
import StudyCaseDetailMeSirve from './components/StudyCaseDetailMeSirve';
import ScrollToTop from './components/ScrollToTop';
import Seo from './components/Seo';

// Every route here must also be listed in src/data/seo.json:
// scripts/prerender.js reads that file to know which pages to generate.
function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Seo />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/One-Month-Big-Changes-Ux-Ui-And-Design-System" element={<StudyCaseDetailNextchange />} />
        <Route path="/Design-Thinking-in-Action-Creating-a-SaaS-EdTech-App" element={<StudyCaseDetailEdden />} />
        <Route path="/From-Hypothesis-to-Product-A-Lean-UX-Journey-in-the-Argentine-Market" element={<StudyCaseDetailMeSirve />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
