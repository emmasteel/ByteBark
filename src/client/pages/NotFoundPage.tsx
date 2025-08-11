import React from 'react'
import { Home, ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export const NotFoundPage: React.FC = () => {
  return (
    <div className="text-center max-w-2xl mx-auto">
      <div className="mb-8">
        <span className="text-6xl mb-4 block">🤔</span>
        <h1 className="text-4xl font-bold mb-4">Page Not Found</h1>
        <p className="text-xl text-gray-600 mb-8">
          Oops! The page you're looking for doesn't exist. 
          Let's get you back on track.
        </p>
      </div>
      
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link to="/" className="btn btn-primary">
          <Home size={18} />
          Go Home
        </Link>
        <button 
          onClick={() => window.history.back()} 
          className="btn btn-secondary"
        >
          <ArrowLeft size={18} />
          Go Back
        </button>
      </div>
    </div>
  )
}