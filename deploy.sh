#!/bin/bash

# 🚀 Sales Management System - Vercel Deployment Script
# This script helps prepare your project for Vercel deployment

echo "🚀 Starting Vercel deployment preparation..."

# Check if git is initialized
if [ ! -d ".git" ]; then
    echo "📁 Initializing Git repository..."
    git init
fi

# Check if files are staged
if [ -z "$(git status --porcelain)" ]; then
    echo "✅ No changes to commit"
else
    echo "📝 Adding files to Git..."
    git add .
    
    echo "💾 Committing changes..."
    git commit -m "Prepare for Vercel deployment - $(date)"
fi

# Check if remote is set
if [ -z "$(git remote -v)" ]; then
    echo "⚠️  No remote repository set!"
    echo "Please run: git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git"
    echo "Then run: git push -u origin main"
else
    echo "🔄 Pushing to remote repository..."
    git push
fi

echo ""
echo "🎯 Next Steps:"
echo "1. Go to https://vercel.com"
echo "2. Create new project"
echo "3. Import your GitHub repository"
echo "4. Configure environment variables"
echo "5. Deploy!"
echo ""
echo "📖 For detailed instructions, see DEPLOYMENT_GUIDE.md"
echo ""
echo "✅ Deployment preparation complete!"
