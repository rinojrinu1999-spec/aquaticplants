// Buyer Page JavaScript
let currentUser = null;
let products = [];
let cart = [];
let wishlist = [];
let notifications = [];
let orders = [];

// Initialize
document.addEventListener('DOMContentLoaded', async function() {
    // Check authentication
    const userStr = localStorage.getItem('currentUser');
    if(!userStr) {
        window.location.href = 'index.html';
        return;
    }
    
    currentUser = JSON.parse(userStr);
    if(currentUser.type !== 'buyer') {
        window.location.href = 'index.html';
        return;
    }

    // Set user avatar
    document.getElementById('userAvatar').textContent = currentUser.username.charAt(0).toUpperCase();

    // Load data
    await loadCategories();
    await loadProducts();
    await loadCart();
    await loadWishlist();
    await loadNotifications();
    await loadOrders();

    // Event listeners
    setupEventListeners();
});

function setupEventListeners() {
    // Search
    document.getElementById('searchBtn').addEventListener('click', handleSearch);
    document.getElementById('searchInput').addEventListener('keypress', function(e) {
        if(e.key === 'Enter') handleSearch();
    });

    // Header buttons
    document.getElementById('cartBtn').addEventListener('click', () => openModal('cartModal'));
    document.getElementById('wishlistBtn').addEventListener('click', () => openModal('wishlistModal'));
    document.getElementById('notificationBtn').addEventListener('click', () => openModal('notificationModal'));

    // Modal close buttons
    document.getElementById('closeCartModal').addEventListener('click', () => closeModal('cartModal'));
    document.getElementById('closeWishlistModal').addEventListener('click', () => closeModal('wishlistModal'));
    document.getElementById('closeNotificationModal').addEventListener('click', () => closeModal('notificationModal'));

    // User menu
    document.getElementById('userAvatar').addEventListener('click', showUserMenu);
    document.addEventListener('click', closeUserMenu);
}

async function loadCategories() {
    try {
        const snapshot = await db.collection('categories').get();
        const categoriesContainer = document.getElementById('categoriesFilter');
        
        snapshot.forEach(doc => {
            const category = doc.data();
            const btn = document.createElement('button');
            btn.className = 'category-btn';
            btn.textContent = category.name;
            btn.dataset.category = doc.id;
            btn.addEventListener('click', () => filterByCategory(doc.id));
            categoriesContainer.appendChild(btn);
        });
    } catch(error) {
        console.error('Error loading categories:', error);
    }
}

async function loadProducts() {
    try {
        const snapshot = await db.collection('products').where('stock', '>', 0).get();
        products = [];
        snapshot.forEach(doc => {
            products.push({ id: doc.id, ...doc.data() });
        });
        displayProducts(products);
    } catch(error) {
        console.error('Error loading products:', error);
    }
}

function displayProducts(productsToShow) {
    const grid = document.getElementById('productsGrid');
    grid.innerHTML = '';

    if(productsToShow.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 40px;">No products found</p>';
        return;
    }

    productsToShow.forEach(product => {
        const card = createProductCard(product);
        grid.appendChild(card);
    });
}

function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const isInWishlist = wishlist.some(item => item.id === product.id);
    const cartItem = cart.find(item => item.id === product.id);
    
    // Use product image if available, otherwise use icon
    const imageHtml = product.image 
        ? `<img src="${product.image}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: cover;">`
        : `<i class="fas fa-leaf"></i>`;
    
    card.innerHTML = `
        <div class="product-image">
            ${imageHtml}
            ${product.stock < 10 ? '<span class="product-badge">Low Stock</span>' : ''}
        </div>
        <div class="product-info">
            <h3 class="product-name">${product.name}</h3>
            <p class="product-category">${product.categoryName || 'Uncategorized'}</p>
            <p class="product-price">₹${product.price}</p>
            <div class="product-actions">
                <button class="btn btn-primary add-to-cart" data-id="${product.id}">
                    <i class="fas fa-cart-plus"></i>
                    ${cartItem ? 'Update Cart' : 'Add to Cart'}
                </button>
                <button class="btn btn-icon wishlist-btn ${isInWishlist ? 'active' : ''}" data-id="${product.id}">
                    <i class="fas fa-heart"></i>
                </button>
            </div>
        </div>
    `;

    // Add event listeners
    card.querySelector('.add-to-cart').addEventListener('click', () => addToCart(product));
    card.querySelector('.wishlist-btn').addEventListener('click', () => toggleWishlist(product));

    return card;
}

async function addToCart(product) {
    const existingItem = cart.find(item => item.id === product.id);
    
    if(existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1,
            image: product.image
        });
    }

    await saveCart();
    updateCartBadge();
    await loadProducts(); // Refresh to show "Update Cart" button
}

async function toggleWishlist(product) {
    const index = wishlist.findIndex(item => item.id === product.id);
    
    if(index > -1) {
        wishlist.splice(index, 1);
    } else {
        wishlist.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image
        });
    }

    await saveWishlist();
    updateWishlistBadge();
    await loadProducts(); // Refresh to update heart icon
}

async function loadCart() {
    try {
        const cartDoc = await db.collection('carts').doc(currentUser.id).get();
        if(cartDoc.exists) {
            cart = cartDoc.data().items || [];
        }
        updateCartBadge();
    } catch(error) {
        console.error('Error loading cart:', error);
    }
}

async function saveCart() {
    try {
        await db.collection('carts').doc(currentUser.id).set({
            items: cart,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch(error) {
        console.error('Error saving cart:', error);
    }
}

async function loadWishlist() {
    try {
        const wishlistDoc = await db.collection('wishlists').doc(currentUser.id).get();
        if(wishlistDoc.exists) {
            wishlist = wishlistDoc.data().items || [];
        }
        updateWishlistBadge();
    } catch(error) {
        console.error('Error loading wishlist:', error);
    }
}

async function saveWishlist() {
    try {
        await db.collection('wishlists').doc(currentUser.id).set({
            items: wishlist,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch(error) {
        console.error('Error saving wishlist:', error);
    }
}

async function loadNotifications() {
    try {
        const snapshot = await db.collection('notifications')
            .where('userId', '==', currentUser.id)
            .orderBy('createdAt', 'desc')
            .limit(50)
            .get();
        
        notifications = [];
        snapshot.forEach(doc => {
            notifications.push({ id: doc.id, ...doc.data() });
        });
        updateNotificationBadge();
    } catch(error) {
        console.error('Error loading notifications:', error);
    }
}

async function loadOrders() {
    try {
        const snapshot = await db.collection('orders')
            .where('userId', '==', currentUser.id)
            .orderBy('createdAt', 'desc')
            .get();
        
        orders = [];
        snapshot.forEach(doc => {
            orders.push({ id: doc.id, ...doc.data() });
        });
    } catch(error) {
        console.error('Error loading orders:', error);
    }
}

function updateCartBadge() {
    const total = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cartBadge').textContent = total;
    
    if(total === 0) {
        document.getElementById('cartBadge').style.display = 'none';
    } else {
        document.getElementById('cartBadge').style.display = 'flex';
    }
}

function updateWishlistBadge() {
    const total = wishlist.length;
    document.getElementById('wishlistBadge').textContent = total;
    
    if(total === 0) {
        document.getElementById('wishlistBadge').style.display = 'none';
    } else {
        document.getElementById('wishlistBadge').style.display = 'flex';
    }
}

function updateNotificationBadge() {
    const unread = notifications.filter(n => !n.read).length;
    document.getElementById('notificationBadge').textContent = unread;
    
    if(unread === 0) {
        document.getElementById('notificationBadge').style.display = 'none';
    } else {
        document.getElementById('notificationBadge').style.display = 'flex';
    }
}

function filterByCategory(categoryId) {
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    if(categoryId === 'all') {
        displayProducts(products);
    } else {
        const filtered = products.filter(p => p.categoryId === categoryId);
        displayProducts(filtered);
    }
}

function handleSearch() {
    const query = document.getElementById('searchInput').value.toLowerCase();
    const filtered = products.filter(p => 
        p.name.toLowerCase().includes(query) ||
        (p.description && p.description.toLowerCase().includes(query))
    );
    displayProducts(filtered);
}

function openModal(modalId) {
    document.getElementById(modalId).style.display = 'flex';
    
    if(modalId === 'cartModal') {
        displayCart();
    } else if(modalId === 'wishlistModal') {
        displayWishlist();
    } else if(modalId === 'notificationModal') {
        displayNotifications();
    }
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

function displayCart() {
    const container = document.getElementById('cartItems');
    container.innerHTML = '';
    
    if(cart.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 40px;">Your cart is empty</p>';
        document.getElementById('cartSummary').innerHTML = '';
        return;
    }
    
    cart.forEach(item => {
        const product = products.find(p => p.id === item.id);
        const imageHtml = (product && product.image) 
            ? `<img src="${product.image}" alt="${item.name}" style="width: 100%; height: 100%; object-fit: cover;">`
            : `<i class="fas fa-leaf"></i>`;
        
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <div class="cart-item-image">
                ${imageHtml}
            </div>
            <div class="cart-item-details">
                <h3 class="cart-item-name">${item.name}</h3>
                <p class="cart-item-price">₹${item.price}</p>
                <div class="quantity-control">
                    <button class="quantity-btn" onclick="updateQuantity('${item.id}', -1)">-</button>
                    <input type="number" class="quantity-input" value="${item.quantity}" min="1" 
                           onchange="updateQuantity('${item.id}', 0, this.value)">
                    <button class="quantity-btn" onclick="updateQuantity('${item.id}', 1)">+</button>
                </div>
            </div>
            <div class="cart-item-actions">
                <button class="btn btn-danger" onclick="removeFromCart('${item.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        container.appendChild(cartItem);
    });
    
    // Display summary
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shipping = 50;
    const total = subtotal + shipping;
    
    document.getElementById('cartSummary').innerHTML = `
        <div class="summary-row">
            <span>Subtotal</span>
            <span>₹${subtotal}</span>
        </div>
        <div class="summary-row">
            <span>Shipping</span>
            <span>₹${shipping}</span>
        </div>
        <div class="summary-row total">
            <span>Total</span>
            <span>₹${total}</span>
        </div>
    `;
}

async function updateQuantity(productId, change, newValue) {
    const item = cart.find(item => item.id === productId);
    if(!item) return;
    
    if(newValue !== undefined) {
        item.quantity = parseInt(newValue) || 1;
    } else {
        item.quantity = Math.max(1, item.quantity + change);
    }
    
    await saveCart();
    updateCartBadge();
    displayCart();
}

async function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    await saveCart();
    updateCartBadge();
    displayCart();
    await loadProducts();
}

function displayWishlist() {
    const container = document.getElementById('wishlistItems');
    container.innerHTML = '';
    
    if(wishlist.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 40px;">Your wishlist is empty</p>';
        return;
    }
    
    wishlist.forEach(item => {
        const product = products.find(p => p.id === item.id);
        const imageHtml = (product && product.image) 
            ? `<img src="${product.image}" alt="${item.name}" style="width: 100%; height: 100%; object-fit: cover;">`
            : `<i class="fas fa-leaf"></i>`;
        
        const wishlistItem = document.createElement('div');
        wishlistItem.className = 'cart-item';
        wishlistItem.innerHTML = `
            <div class="cart-item-image">
                ${imageHtml}
            </div>
            <div class="cart-item-details">
                <h3 class="cart-item-name">${item.name}</h3>
                <p class="cart-item-price">₹${item.price}</p>
            </div>
            <div class="cart-item-actions">
                <button class="btn btn-primary" onclick="addWishlistToCart('${item.id}')">
                    <i class="fas fa-cart-plus"></i> Add to Cart
                </button>
                <button class="btn btn-danger" onclick="removeFromWishlist('${item.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        container.appendChild(wishlistItem);
    });
}

async function addWishlistToCart(productId) {
    const product = products.find(p => p.id === productId);
    if(product) {
        await addToCart(product);
        await removeFromWishlist(productId);
        displayWishlist();
    }
}

async function removeFromWishlist(productId) {
    wishlist = wishlist.filter(item => item.id !== productId);
    await saveWishlist();
    updateWishlistBadge();
    displayWishlist();
    await loadProducts();
}

function displayNotifications() {
    const container = document.getElementById('notificationItems');
    container.innerHTML = '';
    
    if(notifications.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 40px;">No notifications</p>';
        return;
    }
    
    notifications.forEach(notification => {
        const notifItem = document.createElement('div');
        notifItem.className = `cart-item ${notification.read ? '' : 'unread'}`;
        notifItem.innerHTML = `
            <div class="cart-item-details">
                <h3 class="cart-item-name">${notification.title}</h3>
                <p>${notification.message}</p>
                <small>${new Date(notification.createdAt?.toDate()).toLocaleString()}</small>
            </div>
        `;
        container.appendChild(notifItem);
    });
}

function showUserMenu(event) {
    event.preventDefault();
    event.stopPropagation();

    const menuContainer = document.querySelector('.user-menu');
    if(!menuContainer) return;

    const existingMenu = menuContainer.querySelector('.user-menu-dropdown');
    if(existingMenu) {
        existingMenu.remove();
        return;
    }

    const menu = document.createElement('div');
    menu.className = 'user-menu-dropdown';
    menu.innerHTML = `
        <a href="#" data-action="orders"><i class="fas fa-box"></i> My Orders</a>
        <a href="#" data-action="history"><i class="fas fa-history"></i> Order History</a>
        <a href="#" data-action="logout"><i class="fas fa-sign-out-alt"></i> Logout</a>
    `;

    menu.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const action = e.target.closest('a')?.dataset.action;
        if(!action) return;

        if(action === 'orders') {
            viewOrders();
        } else if(action === 'history') {
            viewOrderHistory();
        } else if(action === 'logout') {
            logout();
        }
        closeUserMenu();
    });

    menuContainer.appendChild(menu);
}

function closeUserMenu() {
    const menu = document.querySelector('.user-menu-dropdown');
    if(menu) menu.remove();
}

function viewOrders() {
    openModal('ordersModal');
    displayOrders();
}

function viewOrderHistory() {
    openModal('ordersModal');
    displayOrders();
}

function displayOrders() {
    const container = document.getElementById('ordersList');
    container.innerHTML = '';
    
    if(orders.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 40px;">No orders yet</p>';
        return;
    }
    
    orders.forEach(order => {
        const orderItem = document.createElement('div');
        orderItem.className = 'cart-item';
        orderItem.innerHTML = `
            <div class="cart-item-details">
                <h3 class="cart-item-name">Order #${order.id.substring(0, 8)}</h3>
                <p>Status: ${order.status}</p>
                <p>Total: ₹${order.total}</p>
                <small>${new Date(order.createdAt?.toDate()).toLocaleString()}</small>
            </div>
        `;
        container.appendChild(orderItem);
    });
}

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

// Checkout
document.getElementById('checkoutBtn')?.addEventListener('click', async function() {
    if(cart.length === 0) {
        alert('Your cart is empty');
        return;
    }
    
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const shipping = 50;
    const total = subtotal + shipping;
    
    try {
        const orderData = {
            userId: currentUser.id,
            items: cart,
            subtotal: subtotal,
            shipping: shipping,
            total: total,
            status: 'pending',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        await db.collection('orders').add(orderData);
        
        // Clear cart
        cart = [];
        await saveCart();
        updateCartBadge();
        
        // Create notification
        await db.collection('notifications').add({
            userId: currentUser.id,
            title: 'Order Placed',
            message: `Your order has been placed successfully. Total: ₹${total}`,
            read: false,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        alert('Order placed successfully!');
        closeModal('cartModal');
        await loadOrders();
        await loadNotifications();
    } catch(error) {
        console.error('Checkout error:', error);
        alert('Error placing order. Please try again.');
    }
});

