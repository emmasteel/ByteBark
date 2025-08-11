import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Layout } from './components/common/Layout'
import { HomePage } from './pages/HomePage'
import { DemoListPage } from './pages/DemoListPage'
import { DemoDetailPage } from './pages/DemoDetailPage'
import { CreateDemoPage } from './pages/CreateDemoPage'
import { NotFoundPage } from './pages/NotFoundPage'

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/demos" element={<DemoListPage />} />
          <Route path="/demos/new" element={<CreateDemoPage />} />
          <Route path="/demos/:id" element={<DemoDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </Router>
  )
}

export default App