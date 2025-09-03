#!/usr/bin/env node

console.log('🔧 Vercel Environment Setup');
console.log('');
console.log('To fix the authentication issues, you need to set the VITE_API_URL environment variable in Vercel:');
console.log('');
console.log('1. Go to https://vercel.com/dashboard');
console.log('2. Find your "joinnexora" project');
console.log('3. Click on the project');
console.log('4. Go to "Settings" tab');
console.log('5. Click on "Environment Variables"');
console.log('6. Add a new variable:');
console.log('   - Name: VITE_API_URL');
console.log('   - Value: https://kh86hou5u8.execute-api.ap-southeast-1.amazonaws.com/dev');
console.log('   - Environment: Production, Preview, Development (select all)');
console.log('7. Click "Save"');
console.log('8. Go to "Deployments" tab');
console.log('9. Click "Redeploy" on your latest deployment');
console.log('');
console.log('After redeploying, the authentication should work properly!');
console.log('');
console.log('Alternative: You can also use the Vercel CLI:');
console.log('1. Run: vercel login');
console.log('2. Run: vercel env add VITE_API_URL');
console.log('3. Enter the value: https://kh86hou5u8.execute-api.ap-southeast-1.amazonaws.com/dev');
console.log('4. Select all environments');
console.log('5. Run: vercel --prod'); 