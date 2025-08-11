import React from 'react'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'

export const DemoListPage: React.FC = () => {
  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Demo Collection</h1>
          <p className="text-gray-600">
            Explore AI-generated demo content powered by Azure OpenAI
          </p>
        </div>
        <Link to="/demos/new" className="btn btn-primary">
          <Plus size={18} />
          Create Demo
        </Link>
      </div>

      <div className="card">
        <div className="card-body text-center py-12">
          <span className="text-4xl mb-4 block">🚀</span>
          <h3 className="text-xl font-semibold mb-2">No Demos Yet</h3>
          <p className="text-gray-600 mb-6">
            Get started by creating your first AI-powered demo content.
          </p>
          <Link to="/demos/new" className="btn btn-primary">
            Create Your First Demo
          </Link>
        </div>
      </div>
    </div>
  )
}