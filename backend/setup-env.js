const fs = require('fs');
const path = require('path');

const envContent = `# Environment Variables for Tourism Website Backend

# Environment
NODE_ENV=development

# Server Configuration
PORT=3000

# MongoDB Configuration
MONGODB_URI=mongodb+srv://innovati:1923036e@innovaticluster.fxm3i6t.mongodb.net/tourism_website?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4NzM5Yjg3YThkM2E1YmVkMGU4MGQ3YSIsInJvbGUiOiLZhdiv2YrYsSIsImlhdCI6MTc1NDQwMjkzNywiZXhwIjoxNzU0NDg5MzM3fQ.CjVGT3T0VOdl26891lgOj7JNKt7Hu-V5JzWTkJIphFM
JWT_EXPIRES_IN=1d
REFRESH_TOKEN_SECRET=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4NzM5Yjg3YThkM2E1YmVkMGU4MGQ3YSIsInJvbGUiOiLZhdiv2YrYsSIsInR5cGUiOiJyZWZyZXNoIiwiaWF0IjoxNzU0NDAyOTM3LCJleHAiOjE3NTUwMDc3Mzd9.u6oqepmuUR2LnSGNr29zutQmPbWS56LoeT5drovh-zc

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=digkiiplu
CLOUDINARY_API_KEY=277664817648748
CLOUDINARY_API_SECRET=kK0Y46n3_Kn3JYoZ68zFtZjeop4

# SSL Configuration (Optional - for production)
SSL_KEY_PATH=
SSL_CERT_PATH=
`;

const envPath = path.join(__dirname, '.env');

try {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ .env file created successfully!');
  console.log('📁 Location:', envPath);
  console.log('🔧 The file contains your MongoDB connection string with the database name "tourism_website"');
  console.log('🚀 You can now start your backend server');
} catch (error) {
  console.error('❌ Error creating .env file:', error.message);
  console.log('📝 Please create a .env file manually in the backend directory with the following content:');
  console.log('\n' + envContent);
} 