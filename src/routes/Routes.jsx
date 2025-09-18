import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Launch from "../pages/Launch";
import Callback from "../pages/Callback";

export default function AppRoutes() {
  return (
    <Router>
      <Routes>
        <Route path="/launch" element={<Launch />} />
        <Route path="/callback" element={<Callback />} />
      </Routes>
    </Router>
  );
}
