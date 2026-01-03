import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AssetList } from './components/AssetList';
import { Upload } from './components/Upload';
import { Review } from './components/Review';
import { Show } from './components/Show';

function App() {
  return (
    <BrowserRouter>
      <div className="max-w-6xl mx-auto p-8 bg-gray-100 min-h-screen">
        <Routes>
          <Route path="/" element={<AssetList />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/review/:id" element={<Review />} />
          <Route path="/assets/:id" element={<Show />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
