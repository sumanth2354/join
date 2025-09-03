@echo off
echo 🚀 Starting deployment process...

echo 📦 Building frontend...
call npm run build
if %errorlevel% neq 0 (
    echo ❌ Frontend build failed
    pause
    exit /b 1
)
echo ✅ Frontend build successful

echo 🔧 Deploying backend...
call serverless deploy
if %errorlevel% neq 0 (
    echo ❌ Backend deployment failed
    pause
    exit /b 1
)
echo ✅ Backend deployment successful

echo 📤 Pushing to GitHub...
call git add .
call git commit -m "Deploy: %date% %time%"
call git push origin main
if %errorlevel% neq 0 (
    echo ❌ Failed to push to GitHub
    pause
    exit /b 1
)
echo ✅ Code pushed to GitHub
echo 🔄 Vercel will automatically deploy in a few minutes
echo 🌐 Check deployment status at: https://vercel.com/dashboard

echo 🎉 Deployment process completed!
echo 📱 Your app will be available at: https://joinnexora.com
pause 