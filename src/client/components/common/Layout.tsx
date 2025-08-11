import React from 'react'
import { Link } from 'react-router-dom'
import { Plus, Home, List } from 'lucide-react'

interface LayoutProps {
  children: React.ReactNode
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2 text-xl font-bold text-gray-900">
              <span className="text-2xl">🐺</span>
              ByteBark
            </Link>
            
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/" className="flex items-center gap-2 text-gray-600 hover:text-gray-900">
                <Home size={18} />
                Home
              </Link>
              <Link to="/demos" className="flex items-center gap-2 text-gray-600 hover:text-gray-900">
                <List size={18} />
                Demos
              </Link>
              <Link to="/demos/new" className="btn btn-primary">
                <Plus size={18} />
                New Demo
              </Link>
            </nav>

            {/* Mobile menu button - simplified for now */}
            <div className="md:hidden">
              <Link to="/demos/new" className="btn btn-primary">
                <Plus size={18} />
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {children}
      </main>

      <footer className="bg-white border-t mt-12">
        <div className="container mx-auto px-4 py-6 text-center text-gray-600">
          <p>Built with 💙 and powered by Azure OpenAI</p>
        </div>
      </footer>
    </div>
  )
}