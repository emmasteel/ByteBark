#!/bin/bash

# Prepare application for deployment
# This script is called during the Azure deployment process

echo "🐺 Preparing ByteBark for deployment..."

# Install dependencies
echo "📦 Installing dependencies..."
npm ci --only=production

# Build the application
echo "🔨 Building application..."
npm run build

# Verify the build
echo "✅ Verifying build..."
if [ ! -f "dist/server.js" ]; then
    echo "❌ Server build failed - dist/server.js not found"
    exit 1
fi

if [ ! -f "dist/public/index.html" ]; then
    echo "❌ Client build failed - dist/public/index.html not found"
    exit 1
fi

echo "🎉 Build completed successfully!"
echo "📁 Built files:"
find dist -type f | head -10

echo "🚀 Application ready for deployment!"