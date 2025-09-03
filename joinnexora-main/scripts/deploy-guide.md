# 🚀 Vercel Deployment Guide

## **Current Issue:**
- Manual redeployment not working properly
- Need to delete and recreate project every time
- Environment variables not persisting

## **Solution: Set up Automatic GitHub Integration**

### **Step 1: Connect GitHub to Vercel (if not already connected)**

1. **Go to Vercel Dashboard:** https://vercel.com/dashboard
2. **Click "New Project"**
3. **Import Git Repository:**
   - Select "Import Git Repository"
   - Choose your GitHub account
   - Select the `joinnexora` repository
   - Click "Import"

### **Step 2: Configure Project Settings**

1. **Project Name:** `joinnexora`
2. **Framework Preset:** Vite
3. **Root Directory:** `./` (leave empty)
4. **Build Command:** `npm run build`
5. **Output Directory:** `dist`
6. **Install Command:** `npm install`

### **Step 3: Set Environment Variables**

**IMPORTANT:** Set these BEFORE the first deployment:

1. **Go to "Environment Variables" section**
2. **Add Variable:**
   - **Name:** `VITE_API_URL`
   - **Value:** `https://kh86hou5u8.execute-api.ap-southeast-1.amazonaws.com/dev`
   - **Environment:** Production, Preview, Development (select all)
3. **Click "Save"**

### **Step 4: Deploy**

1. **Click "Deploy"**
2. **Wait for deployment to complete**
3. **Your site will be available at:** `https://joinnexora.com`

## **For Future Updates:**

### **Method 1: Automatic Deployment (Recommended)**
```bash
# Just push to GitHub - Vercel will auto-deploy
git add .
git commit -m "Your commit message"
git push origin main
```

### **Method 2: Manual Deployment**
1. **Go to Vercel Dashboard**
2. **Click on your project**
3. **Go to "Deployments" tab**
4. **Click "Redeploy"** on latest deployment

### **Method 3: Vercel CLI (Alternative)**
```bash
# Login to Vercel
vercel login

# Deploy
vercel --prod
```

## **Troubleshooting:**

### **If deployment fails:**
1. **Check "Functions" tab** for build errors
2. **Check "Logs"** for detailed error messages
3. **Verify environment variables** are set correctly

### **If environment variables are missing:**
1. **Go to "Settings" → "Environment Variables"**
2. **Add missing variables**
3. **Redeploy**

### **If you need to force a fresh deployment:**
1. **Go to "Settings" → "General"**
2. **Scroll to bottom**
3. **Click "Delete Project"**
4. **Recreate following steps above**

## **Current Environment Variables Needed:**
- `VITE_API_URL`: `https://kh86hou5u8.execute-api.ap-southeast-1.amazonaws.com/dev`

## **Backend Deployment:**
```bash
# Deploy backend changes
serverless deploy
```

## **Quick Commands:**
```bash
# Build frontend
npm run build

# Deploy backend
serverless deploy

# Push to GitHub (triggers Vercel auto-deploy)
git add . && git commit -m "Update" && git push
``` 