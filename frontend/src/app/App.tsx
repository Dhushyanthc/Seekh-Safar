import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import DemoLayout from './DemoLayout';
import MobileApp from './MobileApp';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route path="/demo" element={<DemoLayout />} />
          <Route path="*" element={<MobileApp />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}
