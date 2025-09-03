#!/bin/bash

echo "🚀 Starting deployment process..."

# Build the frontend
echo "📦 Building frontend..."
npm run build

if [ $? -eq 0 ]; then
    echo "✅ Frontend build successful"
else
    echo "❌ Frontend build failed"
    exit 1
fi

# Deploy backend
echo "🔧 Deploying backend..."
serverless deploy

if [ $? -eq 0 ]; then
    echo "✅ Backend deployment successful"
else
    echo "❌ Backend deployment failed"
    exit 1
fi

# Commit and push to GitHub (triggers Vercel auto-deploy)
echo "📤 Pushing to GitHub..."
git add .
git commit -m "Deploy: $(date)"
git push origin main

if [ $? -eq 0 ]; then
    echo "✅ Code pushed to GitHub"
    echo "🔄 Vercel will automatically deploy in a few minutes"
    echo "🌐 Check deployment status at: https://vercel.com/dashboard"
else
    echo "❌ Failed to push to GitHub"
    exit 1
fi

echo "🎉 Deployment process completed!"
echo "📱 Your app will be available at: https://joinnexora.com" 