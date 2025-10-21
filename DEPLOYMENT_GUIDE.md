# 🚀 Vercel Deployment Guide for Sales Management System

## 📋 Prerequisites

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **GitHub Account**: For code repository
3. **MongoDB Atlas**: For database hosting
4. **Environment Variables**: Ready for configuration

## 🔧 Step 1: Prepare Your Repository

### 1.1 Push to GitHub
```bash
# Initialize git if not already done
git init

# Add all files
git add .

# Commit changes
git commit -m "Initial commit for Vercel deployment"

# Add remote repository (replace with your GitHub repo URL)
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# Push to GitHub
git push -u origin main
```

## 🌐 Step 2: Deploy Frontend to Vercel

### 2.1 Frontend Deployment
1. Go to [vercel.com](https://vercel.com) and sign in
2. Click **"New Project"**
3. Import your GitHub repository
4. Configure the project:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`

### 2.2 Environment Variables for Frontend
Add these environment variables in Vercel dashboard:
```
VITE_API_URL=https://your-backend-url.vercel.app/api/v1
VITE_APP_NAME=نظام ادارة المبيعات
```

## 🔧 Step 3: Deploy Backend to Vercel

### 3.1 Backend Deployment
1. Create another project in Vercel
2. Import the same GitHub repository
3. Configure the project:
   - **Framework Preset**: Node.js
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Output Directory**: (leave empty)
   - **Install Command**: `npm install`

### 3.2 Environment Variables for Backend
Add these environment variables in Vercel dashboard:
```
NODE_ENV=production
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/tourism_website
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=90d
CLOUDINARY_CLOUD_NAME=your-cloudinary-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
```

## 🔗 Step 4: Update API URLs

### 4.1 Update Frontend API Configuration
Update `frontend/src/api/index.js`:
```javascript
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://your-backend-url.vercel.app/api/v1';
```

### 4.2 Update CORS Configuration
Update `backend/server.js` to allow your frontend domain:
```javascript
app.use(cors({
  origin: ['https://your-frontend-url.vercel.app', 'http://localhost:5173'],
  credentials: true
}));
```

## 🎯 Step 5: Domain Configuration

### 5.1 Custom Domain (Optional)
1. In Vercel dashboard, go to your project
2. Click **"Domains"**
3. Add your custom domain
4. Update DNS records as instructed

### 5.2 Update Environment Variables
After getting your Vercel URLs, update:
- Frontend: `VITE_API_URL` with your backend URL
- Backend: CORS origin with your frontend URL

## 📊 Step 6: Database Setup

### 6.1 MongoDB Atlas Configuration
1. Create a MongoDB Atlas cluster
2. Create a database user
3. Whitelist Vercel IP addresses (0.0.0.0/0 for all)
4. Get connection string and add to backend environment variables

### 6.2 Initial Data Setup
Run these scripts on your MongoDB Atlas:
```javascript
// Create admin user
db.employees.insertOne({
  name: "مدير النظام",
  username: "admin",
  password: "$2b$12$hashedpassword", // Use bcrypt to hash
  role: "مدير",
  status: "نشط"
});
```

## 🚀 Step 7: Deploy and Test

### 7.1 Deploy Both Projects
1. Deploy frontend first
2. Deploy backend second
3. Update frontend with backend URL
4. Redeploy frontend

### 7.2 Test Your Deployment
1. Visit your frontend URL
2. Try logging in with admin credentials
3. Test all major features:
   - Dashboard
   - Excel import
   - Employee management
   - Customer management
   - Invoice creation

## 🔧 Troubleshooting

### Common Issues:

1. **CORS Errors**: Update backend CORS configuration
2. **API Not Found**: Check API URL configuration
3. **Database Connection**: Verify MongoDB Atlas settings
4. **Build Failures**: Check Node.js version compatibility

### Debug Steps:
1. Check Vercel function logs
2. Verify environment variables
3. Test API endpoints directly
4. Check browser console for errors

## 📱 Mobile Responsiveness

Your system is already mobile-responsive with Tailwind CSS, so it will work great on all devices!

## 🎉 Success!

Once deployed, your sales management system will be live at:
- **Frontend**: `https://your-project.vercel.app`
- **Backend API**: `https://your-backend-project.vercel.app`

## 📞 Support

If you encounter any issues during deployment, check:
1. Vercel documentation
2. MongoDB Atlas documentation
3. Your environment variables
4. Network connectivity

---

**🎯 Your sales management system is now live and ready for business!** 🚀
