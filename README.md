# AquaPlants - Aquatic Plants E-Commerce Website

A complete e-commerce platform for selling aquatic plants with separate buyer and seller dashboards.

## Features

### 🎨 Login Page
- Beautiful, modern login interface
- User registration with buyer/seller selection
- Secure authentication
- Remember me functionality

### 🛒 Buyer Dashboard
- **Product Browsing**: View all available aquatic plants
- **Search & Filter**: Search products and filter by categories
- **Shopping Cart**: Add products, update quantities, remove items
- **Wishlist**: Save favorite products for later
- **Notifications**: Real-time order and system notifications
- **Order Management**: View orders and order history
- **Checkout**: Complete purchase flow

### 🏪 Seller Dashboard
- **Product Management**: Add, view, and delete products
- **Category Management**: Create and delete product categories
- **Stock Management**: Update product stock quantities
- **Order Management**: View and update order statuses
- **Order Tracking**: Monitor all buyer orders

## Setup Instructions

### 1. Firebase Configuration

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or use an existing one
3. Enable Firestore Database
4. Copy your Firebase config
5. Open `firebase-config.js` and replace with your credentials:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 2. Firestore Security Rules

Go to Firebase Console → Firestore Database → Rules and add:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if true;
    }
    match /products/{productId} {
      allow read, write: if true;
    }
    match /categories/{categoryId} {
      allow read, write: if true;
    }
    match /carts/{cartId} {
      allow read, write: if true;
    }
    match /wishlists/{wishlistId} {
      allow read, write: if true;
    }
    match /orders/{orderId} {
      allow read, write: if true;
    }
    match /notifications/{notificationId} {
      allow read, write: if true;
    }
  }
}
```

### 3. Firestore Indexes

Create these indexes in Firestore:
- `notifications`: `userId` (Ascending), `createdAt` (Descending)
- `orders`: `userId` (Ascending), `createdAt` (Descending)

### 4. Run the Application

1. Open `index.html` in a web browser
2. Register a new account (choose Buyer or Seller)
3. Start using the platform!

## File Structure

```
├── index.html          # Login/Registration page
├── buyer.html          # Buyer dashboard
├── seller.html         # Seller dashboard
├── styles.css          # All styles
├── firebase-config.js  # Firebase configuration
├── auth.js             # Authentication logic
├── buyer.js            # Buyer page functionality
├── seller.js           # Seller page functionality
└── README.md           # This file
```

## Usage Guide

### For Buyers:
1. Register/Login as a Buyer
2. Browse products on the main page
3. Use search or category filters to find plants
4. Add products to cart or wishlist
5. View cart, update quantities, and checkout
6. Track orders in "My Orders"
7. Receive notifications for order updates

### For Sellers:
1. Register/Login as a Seller
2. Add product categories first
3. Add products with name, price, category, stock, and description
4. Manage stock quantities in Stock Management
5. View all orders from buyers
6. Update order status (Pending → Processing → Shipped → Delivered)

## Features in Detail

### Product Management (Seller)
- Add products with full details
- Delete products
- View all products in a table
- Organize by categories

### Category Management (Seller)
- Create new categories
- Delete categories
- Products automatically become "Uncategorized" if their category is deleted

### Stock Management (Seller)
- View current stock for all products
- Update stock quantities
- Real-time updates

### Order Management (Seller)
- View all orders from buyers
- See order details (items, quantities, totals)
- Update order status
- Automatic notifications sent to buyers on status change

### Shopping Experience (Buyer)
- Beautiful product cards
- Low stock indicators
- Quick add to cart/wishlist
- Real-time cart updates
- Order placement
- Order tracking

## Technologies Used

- **HTML5**: Structure
- **CSS3**: Styling with modern design
- **JavaScript**: Functionality
- **Firebase Firestore**: Database
- **Font Awesome**: Icons
- **Google Fonts**: Typography (Poppins)

## Security Notes

⚠️ **Important**: The current security rules allow full access for development. For production:

1. Implement Firebase Authentication
2. Update security rules to restrict access based on user roles
3. Hash passwords (currently stored in plain text for simplicity)
4. Add input validation
5. Implement rate limiting

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Future Enhancements

- [ ] Image upload for products
- [ ] Payment gateway integration
- [ ] Email notifications
- [ ] Product reviews and ratings
- [ ] Advanced search filters
- [ ] Product recommendations
- [ ] Seller analytics dashboard
- [ ] Inventory alerts
- [ ] Shipping management

## License

This project is open source and available for personal and commercial use.

## Support

For issues or questions, please check the code comments or Firebase documentation.

---

**Enjoy selling and buying aquatic plants! 🌿💧**

