# 🔧 Environment Variables Template for Vercel Deployment

## Frontend Environment Variables (.env.local)
```
VITE_API_URL=https://your-backend-url.vercel.app/api/v1
VITE_APP_NAME=نظام ادارة المبيعات
```

## Backend Environment Variables
```
NODE_ENV=production
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/tourism_website
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random
JWT_EXPIRES_IN=90d
JWT_COOKIE_EXPIRES_IN=90

# Cloudinary Configuration (for file uploads)
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret

# Email Configuration (if needed)
EMAIL_FROM=noreply@yourdomain.com
EMAIL_USERNAME=your-email@yourdomain.com
EMAIL_PASSWORD=your-email-password
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
```

## 🔐 Security Notes:
- Use strong, random JWT secrets
- Never commit these files to Git
- Use Vercel's environment variables section
- Rotate secrets regularly
- Use HTTPS in production

## 📝 Instructions:
1. Copy these variables to Vercel dashboard
2. Replace placeholder values with actual credentials
3. Keep these secure and private
4. Test with staging environment first
