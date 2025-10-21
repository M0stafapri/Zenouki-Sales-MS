# PowerShell script to create .env file
$envContent = @"
# Environment Variables for Tourism Website Backend

# Environment
NODE_ENV=development

# Server Configuration
PORT=3000

# MongoDB Configuration
MONGODB_URI=mongodb+srv://innovati:1923036e@innovaticluster.fxm3i6t.mongodb.net/?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=f93420537d54563d3e611f198c7c27c601859516968c4708dfaaa331486b97ed7e908bc4515f77bcf125c51e691f12a6e51ce259a3dc91a99d93b6cf38e47452
JWT_EXPIRES_IN=1d
REFRESH_TOKEN_SECRET=51d36850ec5b0f6d4151c63d19e416d828f9aafea74d62d6a998c925cb31e9bbe54f848c149f5cb231dc9e9d9ac26b42b158ee5ad3abd3e822bb1a60e1575341

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=digkiiplu
CLOUDINARY_API_KEY=277664817648748
CLOUDINARY_API_SECRET=kK0Y46n3_Kn3JYoZ68zFtZjeop4

# SSL Configuration (Optional - for production)
SSL_KEY_PATH=
SSL_CERT_PATH=
"@

$envContent | Out-File -FilePath ".env" -Encoding UTF8
Write-Host "✅ .env file created successfully!" -ForegroundColor Green 