import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Zap, Brain, Cloud } from 'lucide-react'

export const HomePage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto">
      {/* Hero Section */}
      <section className="text-center mb-12">
        <div className="mb-8">
          <span className="text-6xl mb-4 block">🐺</span>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Welcome to ByteBark
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            A UX-driven Node.js web application that demonstrates Azure OpenAI integration 
            for creating and managing demo data with modern development workflows.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/demos" className="btn btn-primary text-lg px-8 py-3">
            Explore Demos
            <ArrowRight size={20} />
          </Link>
          <Link to="/demos/new" className="btn btn-secondary text-lg px-8 py-3">
            Create New Demo
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section className="mb-12">
        <h2 className="text-2xl font-bold text-center mb-8">Core Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="card text-center">
            <div className="card-body">
              <div className="text-3xl mb-4">
                <Brain className="mx-auto text-blue-600" size={48} />
              </div>
              <h3 className="text-xl font-semibold mb-2">Azure OpenAI Integration</h3>
              <p className="text-gray-600">
                Leverage the power of GPT models to generate intelligent demo content 
                with seamless Azure integration.
              </p>
            </div>
          </div>

          <div className="card text-center">
            <div className="card-body">
              <div className="text-3xl mb-4">
                <Zap className="mx-auto text-yellow-600" size={48} />
              </div>
              <h3 className="text-xl font-semibold mb-2">Modern UX Design</h3>
              <p className="text-gray-600">
                Built with user experience as the primary focus, featuring responsive 
                design and intuitive interfaces.
              </p>
            </div>
          </div>

          <div className="card text-center">
            <div className="card-body">
              <div className="text-3xl mb-4">
                <Cloud className="mx-auto text-green-600" size={48} />
              </div>
              <h3 className="text-xl font-semibold mb-2">Azure Cloud Native</h3>
              <p className="text-gray-600">
                Fully integrated with Azure services including Cosmos DB and 
                App Services for scalable deployment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Start Section */}
      <section className="card">
        <div className="card-header">
          <h2 className="text-2xl font-semibold">Quick Start Guide</h2>
        </div>
        <div className="card-body">
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-semibold">
                1
              </span>
              <div>
                <h4 className="font-semibold">Configure Azure Services</h4>
                <p className="text-gray-600">
                  Set up your Azure OpenAI and Cosmos DB instances, then update your environment variables.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-semibold">
                2
              </span>
              <div>
                <h4 className="font-semibold">Create Your First Demo</h4>
                <p className="text-gray-600">
                  Use our intuitive interface to create demo content with AI-powered generation.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-4">
              <span className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-semibold">
                3
              </span>
              <div>
                <h4 className="font-semibold">Explore and Iterate</h4>
                <p className="text-gray-600">
                  Browse existing demos, generate new content, and experience the power of Azure AI.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}