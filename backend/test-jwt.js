require('dotenv').config();
const jwt = require('jsonwebtoken');

console.log('🔍 Testing JWT Configuration...\n');

// Check if JWT_SECRET is set
if (!process.env.JWT_SECRET) {
  console.error('❌ JWT_SECRET is not set in environment variables');
  process.exit(1);
}

console.log('✅ JWT_SECRET is configured');
console.log('📝 JWT_SECRET length:', process.env.JWT_SECRET.length);
console.log('📝 JWT_SECRET preview:', process.env.JWT_SECRET.substring(0, 20) + '...');

// Test token generation
try {
  const testPayload = { id: 'test123', role: 'مدير' };
  const token = jwt.sign(testPayload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d'
  });
  
  console.log('\n✅ Token generated successfully');
  console.log('📝 Token preview:', token.substring(0, 50) + '...');
  
  // Test token verification
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  console.log('✅ Token verified successfully');
  console.log('📝 Decoded payload:', decoded);
  
} catch (error) {
  console.error('❌ JWT Error:', error.message);
  process.exit(1);
}

console.log('\n🎉 JWT configuration is working correctly!'); 