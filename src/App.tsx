import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AssetList } from './components/AssetList';
import { Upload } from './components/Upload';
import { Review } from './components/Review';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <Routes>
          <Route path="/" element={<AssetList />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/review/:id" element={<Review />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
