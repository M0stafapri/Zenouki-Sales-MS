# Dawlya Tourism Management System

A comprehensive Node.js and React-based tourism management system for handling customers, suppliers, invoices, quotations, and trips.

## 🚀 Features

### **Customer Management**
- Add, edit, and delete customers
- Customer code system for easy identification
- Car type assignment for each customer
- Excel export functionality

### **Supplier/Item Management**
- Manage suppliers as items with codes
- Item code, name, unit price, and default quantity
- Bulk item addition support
- Excel export functionality

### **Invoice Management**
- Direct invoice creation without trip dependency
- Car type selection for sales representatives
- Item-based invoice items with auto-fill functionality
- Excel export for invoices
- Clean, simplified interface without financial calculations

### **Quotation Management**
- Create and manage quotations
- Item-based quotation system
- PDF export functionality

### **Trip Management**
- Comprehensive trip tracking
- Customer and supplier integration
- Calendar and table views
- Status management

### **Car Type Management**
- Manage different car types
- Link car types to customers and invoices
- CRUD operations for car types

## 🛠️ Technology Stack

### **Backend**
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Bcrypt** for password hashing
- **ExcelJS** for Excel file generation

### **Frontend**
- **React** with Vite
- **React Router** for navigation
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **Lucide React** for icons

## 📦 Installation

### **Prerequisites**
- Node.js (v14 or higher)
- MongoDB
- Git

### **Backend Setup**
```bash
cd backend
npm install
npm run start:dev
```

### **Frontend Setup**
```bash
cd frontend
npm install
npm run dev
```

## 🔧 Configuration

### **Environment Variables**
Create a `.env` file in the backend directory:

```env
MONGODB_URI=mongodb://localhost:27017/tourism_website
JWT_SECRET=your_jwt_secret_here
REFRESH_TOKEN_SECRET=your_refresh_token_secret_here
PORT=5000
```

### **Database Setup**
The system will automatically create the necessary collections and indexes when you first run the application.

## 👤 Default Admin User

After setting up the database, create an admin user:

```bash
cd backend
node createAdmin.js
```

Default credentials:
- Username: `touch`
- Password: `touch123`

## 📊 Database Schema

### **Customers**
- Customer code (unique)
- Name, phone, WhatsApp
- Car type assignment

### **Suppliers (Items)**
- Item code (unique)
- Name, unit price, default quantity

### **Invoices**
- Invoice number, date
- Customer information
- Car type for sales rep
- Item-based invoice items

### **Car Types**
- Name and description
- Linked to customers and invoices

## 🚀 Usage

1. **Start the application** by running both backend and frontend
2. **Login** with admin credentials
3. **Add customers** with customer codes and car types
4. **Add suppliers/items** with item codes and pricing
5. **Create invoices** directly with item selection
6. **Manage trips** and link them to customers
7. **Export data** to Excel for reporting

## 📁 Project Structure

```
├── backend/
│   ├── controllers/     # Route controllers
│   ├── models/         # Database models
│   ├── routes/         # API routes
│   ├── services/       # Business logic
│   ├── utils/          # Utility functions
│   └── server.js       # Main server file
├── frontend/
│   ├── src/
│   │   ├── components/ # Reusable components
│   │   ├── pages/      # Page components
│   │   ├── api/        # API integration
│   │   ├── context/    # React context
│   │   └── features/   # Feature-specific components
│   └── public/         # Static assets
└── README.md
```

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control
- Input validation and sanitization

## 📈 Performance Features

- Optimized database queries
- Efficient state management
- Responsive design
- Excel export optimization

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 📞 Support

For support and questions, please contact the development team.

---

**Note**: This system is designed for commercial registration purposes and includes non-taxable invoice generation as per business requirements.