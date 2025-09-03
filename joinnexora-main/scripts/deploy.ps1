# PowerShell Deployment Script for Windows

Write-Host "🚀 Starting deployment process..." -ForegroundColor Green

# Build the frontend
Write-Host "📦 Building frontend..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Frontend build successful" -ForegroundColor Green
} else {
    Write-Host "❌ Frontend build failed" -ForegroundColor Red
    exit 1
}

# Deploy backend
Write-Host "🔧 Deploying backend..." -ForegroundColor Yellow
serverless deploy

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Backend deployment successful" -ForegroundColor Green
} else {
    Write-Host "❌ Backend deployment failed" -ForegroundColor Red
    exit 1
}

# Commit and push to GitHub (triggers Vercel auto-deploy)
Write-Host "📤 Pushing to GitHub..." -ForegroundColor Yellow
git add .
git commit -m "Deploy: $(Get-Date)"
git push origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Code pushed to GitHub" -ForegroundColor Green
    Write-Host "🔄 Vercel will automatically deploy in a few minutes" -ForegroundColor Cyan
    Write-Host "🌐 Check deployment status at: https://vercel.com/dashboard" -ForegroundColor Cyan
} else {
    Write-Host "❌ Failed to push to GitHub" -ForegroundColor Red
    exit 1
}

Write-Host "🎉 Deployment process completed!" -ForegroundColor Green
Write-Host "📱 Your app will be available at: https://joinnexora.com" -ForegroundColor Cyan 