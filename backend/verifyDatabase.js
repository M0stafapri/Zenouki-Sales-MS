const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// Simple Employee schema (same as your model)
const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  personalPhone: { type: String, required: true },
  username: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  position: { type: String, required: true },
  role: { type: String, required: true },
  baseSalary: { type: Number, required: true },
  employmentDate: { type: Date, required: true },
  status: { type: String, default: 'نشط' }
});

// Hash password before saving
employeeSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
employeeSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const Employee = mongoose.model('Employee', employeeSchema);

const verifyAndFixDatabase = async () => {
  try {
    console.log('🔍 Database Verification & Admin Setup');
    console.log('=====================================\n');
    
    // Test database connection
    console.log('🔌 Testing database connection...');
    await mongoose.connect('mongodb+srv://innovati:1923036e@innovaticluster.fxm3i6t.mongodb.net/tourism_website?retryWrites=true&w=majority');
    console.log('✅ Database connected successfully');
    
    // Check if database exists and has collections
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    console.log(`\n📁 Found ${collections.length} collections:`);
    collections.forEach(col => console.log(`   - ${col.name}`));
    
    // Check if employees collection exists
    const employeeCollection = db.collection('employees');
    const employeeCount = await employeeCollection.countDocuments();
    console.log(`\n👥 Employee count: ${employeeCount}`);
    
    // Delete any existing touch user
    console.log('\n🗑️  Cleaning up existing touch user...');
    await Employee.deleteMany({ username: 'touch' });
    
    // Create new touch admin user
    console.log('👤 Creating touch admin user...');
    const adminUser = await Employee.create({
      username: 'touch',
      password: 'touch123',
      name: 'Touch Elzenouki',
      personalPhone: '+201281197479',
      position: 'مدير عام',
      role: 'مدير',
      baseSalary: 10000,
      employmentDate: new Date(),
      status: 'نشط',
    });
    
    console.log('✅ Admin user created successfully!');
    
    // Verify the user was created correctly
    console.log('\n🔍 Verifying user creation...');
    const createdUser = await Employee.findOne({ username: 'touch' }).select('+password');
    
    if (createdUser) {
      console.log('✅ User found in database');
      console.log(`   Username: ${createdUser.username}`);
      console.log(`   Name: ${createdUser.name}`);
      console.log(`   Role: ${createdUser.role}`);
      console.log(`   Status: ${createdUser.status}`);
      console.log(`   Password hash: ${createdUser.password.substring(0, 20)}...`);
      
      // Test password comparison
      console.log('\n🧪 Testing password comparison...');
      const isPasswordValid = await createdUser.comparePassword('touch123');
      console.log(`   Password "touch123" test: ${isPasswordValid ? '✅ VALID' : '❌ INVALID'}`);
      
      // Test with bcrypt directly
      const directBcryptTest = await bcrypt.compare('touch123', createdUser.password);
      console.log(`   Direct bcrypt test: ${directBcryptTest ? '✅ VALID' : '❌ INVALID'}`);
      
      if (isPasswordValid) {
        console.log('\n🎉 SUCCESS! Login should work now!');
        console.log('\n📋 Login Credentials:');
        console.log('   Username: touch');
        console.log('   Password: touch123');
        console.log('\n📝 Next steps:');
        console.log('   1. Make sure your backend server is running');
        console.log('   2. Try logging in with the credentials above');
        console.log('   3. If still having issues, check your backend logs');
      } else {
        console.log('\n❌ Password test failed - there may be an issue with password hashing');
      }
    } else {
      console.log('❌ User not found after creation - something went wrong');
    }
    
    // Show all users in database
    console.log('\n📋 All users in database:');
    const allUsers = await Employee.find({});
    allUsers.forEach((user, index) => {
      console.log(`   ${index + 1}. ${user.username} - ${user.name} - ${user.role}`);
    });
    
  } catch (error) {
    console.error('🔴 Error:', error.message);
    
    if (error.name === 'ValidationError') {
      console.log('\n💡 Validation Errors:');
      Object.keys(error.errors).forEach(field => {
        console.log(`   ${field}: ${error.errors[field].message}`);
      });
    }
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
      console.log('\n🔌 Disconnected from MongoDB');
    }
    process.exit(0);
  }
};

// Run the verification
verifyAndFixDatabase();
