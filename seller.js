// Seller Page JavaScript
let currentUser = null;
let products = [];
let categories = [];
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
    if(currentUser.type !== 'seller') {
        window.location.href = 'index.html';
        return;
    }

    // Set user avatar
    document.getElementById('userAvatar').textContent = currentUser.username.charAt(0).toUpperCase();

    // Load data
    await loadCategories();
    await loadProducts();
    await loadOrders();

    // Setup event listeners
    setupEventListeners();
});

function setupEventListeners() {
    // Sidebar navigation
    document.querySelectorAll('.sidebar-menu a').forEach(link => {
        link.addEventListener('click', function(e) {
            if(this.getAttribute('onclick')) return; // Skip logout
            
            e.preventDefault();
            const section = this.dataset.section;
            switchSection(section);
            
            // Update active state
            document.querySelectorAll('.sidebar-menu a').forEach(a => a.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // Forms
    document.getElementById('addProductForm').addEventListener('submit', handleAddProduct);
    document.getElementById('addCategoryForm').addEventListener('submit', handleAddCategory);
}

function switchSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.style.display = 'none';
    });

    // Show selected section
    document.getElementById(sectionName + 'Section').style.display = 'block';

    // Load section-specific data
    if(sectionName === 'products') {
        displayProducts();
    } else if(sectionName === 'categories') {
        displayCategories();
    } else if(sectionName === 'orders') {
        displayOrders();
    } else if(sectionName === 'stock') {
        displayStock();
    }
}

async function loadCategories() {
    try {
        const snapshot = await db.collection('categories').get();
        categories = [];
        snapshot.forEach(doc => {
            categories.push({ id: doc.id, ...doc.data() });
        });
        
        // Populate category dropdown
        const select = document.getElementById('productCategory');
        select.innerHTML = '<option value="">Select Category</option>';
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id;
            option.textContent = cat.name;
            select.appendChild(option);
        });
    } catch(error) {
        console.error('Error loading categories:', error);
    }
}

async function loadProducts() {
    try {
        const snapshot = await db.collection('products').get();
        products = [];
        snapshot.forEach(doc => {
            products.push({ id: doc.id, ...doc.data() });
        });
        displayProducts();
    } catch(error) {
        console.error('Error loading products:', error);
    }
}

function displayProducts() {
    const tbody = document.getElementById('productsTable');
    tbody.innerHTML = '';

    if(products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 20px;">No products yet</td></tr>';
        return;
    }

    products.forEach(product => {
        const category = categories.find(c => c.id === product.categoryId);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${product.name}</td>
            <td>${category ? category.name : 'Uncategorized'}</td>
            <td>₹${product.price}</td>
            <td>${product.stock}</td>
            <td>
                <button class="btn btn-danger" onclick="deleteProduct('${product.id}')">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

async function handleAddProduct(e) {
    e.preventDefault();
    
    const name = document.getElementById('productName').value.trim();
    const price = parseFloat(document.getElementById('productPrice').value);
    const categoryId = document.getElementById('productCategory').value;
    const stock = parseInt(document.getElementById('productStock').value);
    const description = document.getElementById('productDescription').value.trim();
    const imageFile = document.getElementById('productImage').files[0];

    if(!name || !price || !categoryId || stock < 0) {
        alert('Please fill in all required fields');
        return;
    }

    const addBtn = document.getElementById('addProductBtn');
    const originalText = addBtn.innerHTML;
    addBtn.disabled = true;
    addBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding Product...';

    try {
        const category = categories.find(c => c.id === categoryId);
        let imageUrl = '';
        
        // Upload image if provided
        if(imageFile) {
            try {
                imageUrl = await uploadProductImage(imageFile);
            } catch(uploadError) {
                console.error('Image upload error:', uploadError);
                alert('Product added but image upload failed. You can update the image later.');
            }
        }
        
        await db.collection('products').add({
            name: name,
            price: price,
            categoryId: categoryId,
            categoryName: category ? category.name : '',
            stock: stock,
            description: description,
            image: imageUrl,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        alert('Product added successfully!');
        document.getElementById('addProductForm').reset();
        document.getElementById('imagePreview').style.display = 'none';
        document.getElementById('previewImg').src = '';
        await loadProducts();
    } catch(error) {
        console.error('Error adding product:', error);
        alert('Error adding product. Please try again.');
    } finally {
        addBtn.disabled = false;
        addBtn.innerHTML = originalText;
    }
}

async function uploadProductImage(file) {
    return new Promise((resolve, reject) => {
        // Validate file type
        if(!file.type.startsWith('image/')) {
            reject(new Error('File must be an image'));
            return;
        }
        
        // Validate file size (max 5MB)
        if(file.size > 5 * 1024 * 1024) {
            reject(new Error('Image size must be less than 5MB'));
            return;
        }
        
        // Create a unique filename
        const fileName = 'products/' + Date.now() + '_' + file.name;
        const storageRef = storage.ref(fileName);
        
        // Upload file
        const uploadTask = storageRef.put(file);
        
        uploadTask.on('state_changed',
            (snapshot) => {
                // Progress tracking (optional)
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                console.log('Upload progress: ' + progress + '%');
            },
            (error) => {
                console.error('Upload error:', error);
                reject(error);
            },
            () => {
                // Upload completed successfully
                uploadTask.snapshot.ref.getDownloadURL().then((downloadURL) => {
                    resolve(downloadURL);
                }).catch((error) => {
                    reject(error);
                });
            }
        );
    });
}

function previewImage(event) {
    const file = event.target.files[0];
    if(file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('previewImg').src = e.target.result;
            document.getElementById('imagePreview').style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
}

function removeImage() {
    document.getElementById('productImage').value = '';
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('previewImg').src = '';
}

async function deleteProduct(productId) {
    if(!confirm('Are you sure you want to delete this product?')) {
        return;
    }

    try {
        await db.collection('products').doc(productId).delete();
        alert('Product deleted successfully!');
        await loadProducts();
    } catch(error) {
        console.error('Error deleting product:', error);
        alert('Error deleting product. Please try again.');
    }
}

function displayCategories() {
    const tbody = document.getElementById('categoriesTable');
    tbody.innerHTML = '';

    if(categories.length === 0) {
        tbody.innerHTML = '<tr><td colspan="2" style="text-align: center; padding: 20px;">No categories yet</td></tr>';
        return;
    }

    categories.forEach(category => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${category.name}</td>
            <td>
                <button class="btn btn-danger" onclick="deleteCategory('${category.id}')">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

async function handleAddCategory(e) {
    e.preventDefault();
    
    const name = document.getElementById('categoryName').value.trim();

    if(!name) {
        alert('Please enter a category name');
        return;
    }

    const addBtn = document.querySelector('#addCategoryForm button[type="submit"]');
    const originalText = addBtn.innerHTML;
    addBtn.disabled = true;
    addBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding Category...';

    try {
        if(typeof db === 'undefined') {
            throw new Error('Database not initialized. Please refresh the page.');
        }

        // Check if category already exists
        const existing = categories.find(c => c.name.toLowerCase() === name.toLowerCase());
        if(existing) {
            alert('Category already exists');
            addBtn.disabled = false;
            addBtn.innerHTML = originalText;
            return;
        }

        await db.collection('categories').add({
            name: name,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        alert('Category added successfully!');
        document.getElementById('addCategoryForm').reset();
        await loadCategories();
        displayCategories();
    } catch(error) {
        console.error('Error adding category:', error);
        let errorMsg = 'Error adding category. ';
        if(error.code === 'permission-denied') {
            errorMsg += 'Please check your Firestore security rules.';
        } else if(error.message) {
            errorMsg += error.message;
        } else {
            errorMsg += 'Please try again.';
        }
        alert(errorMsg);
    } finally {
        addBtn.disabled = false;
        addBtn.innerHTML = originalText;
    }
}

async function deleteCategory(categoryId) {
    if(!confirm('Are you sure you want to delete this category? Products in this category will become uncategorized.')) {
        return;
    }

    try {
        await db.collection('categories').doc(categoryId).delete();
        alert('Category deleted successfully!');
        await loadCategories();
        displayCategories();
    } catch(error) {
        console.error('Error deleting category:', error);
        alert('Error deleting category. Please try again.');
    }
}

async function loadOrders() {
    try {
        const snapshot = await db.collection('orders')
            .orderBy('createdAt', 'desc')
            .get();
        
        orders = [];
        snapshot.forEach(doc => {
            orders.push({ id: doc.id, ...doc.data() });
        });
        displayOrders();
    } catch(error) {
        console.error('Error loading orders:', error);
    }
}

function displayOrders() {
    const container = document.getElementById('ordersList');
    container.innerHTML = '';

    if(orders.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 40px;">No orders yet</p>';
        return;
    }

    orders.forEach(order => {
        const orderCard = document.createElement('div');
        orderCard.className = 'cart-container';
        orderCard.style.marginBottom = '20px';
        
        let itemsHtml = '';
        order.items.forEach(item => {
            itemsHtml += `
                <div class="cart-item">
                    <div class="cart-item-details">
                        <h3 class="cart-item-name">${item.name}</h3>
                        <p>Quantity: ${item.quantity} × ₹${item.price} = ₹${item.quantity * item.price}</p>
                    </div>
                </div>
            `;
        });

        orderCard.innerHTML = `
            <h3>Order #${order.id.substring(0, 8)}</h3>
            <p><strong>Status:</strong> <span id="status-${order.id}">${order.status}</span></p>
            <p><strong>Total:</strong> ₹${order.total}</p>
            <p><strong>Date:</strong> ${new Date(order.createdAt?.toDate()).toLocaleString()}</p>
            <div style="margin-top: 20px;">
                <h4>Items:</h4>
                ${itemsHtml}
            </div>
            <div style="margin-top: 20px;">
                <label>Update Status:</label>
                <select id="statusSelect-${order.id}" onchange="updateOrderStatus('${order.id}', this.value)">
                    <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>Processing</option>
                    <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>Shipped</option>
                    <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                    <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                </select>
            </div>
        `;
        container.appendChild(orderCard);
    });
}

async function updateOrderStatus(orderId, newStatus) {
    try {
        await db.collection('orders').doc(orderId).update({
            status: newStatus,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        // Update UI
        document.getElementById(`status-${orderId}`).textContent = newStatus;
        
        // Create notification for buyer
        const order = orders.find(o => o.id === orderId);
        if(order) {
            await db.collection('notifications').add({
                userId: order.userId,
                title: 'Order Status Updated',
                message: `Your order #${orderId.substring(0, 8)} status has been updated to: ${newStatus}`,
                read: false,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        }

        alert('Order status updated successfully!');
    } catch(error) {
        console.error('Error updating order status:', error);
        alert('Error updating order status. Please try again.');
    }
}

function displayStock() {
    const tbody = document.getElementById('stockTable');
    tbody.innerHTML = '';

    if(products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 20px;">No products yet</td></tr>';
        return;
    }

    products.forEach(product => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${product.name}</td>
            <td id="stock-${product.id}">${product.stock}</td>
            <td>
                <input type="number" id="stockInput-${product.id}" value="${product.stock}" min="0" 
                       style="width: 100px; padding: 8px; border: 2px solid var(--border-color); border-radius: 5px;">
            </td>
            <td>
                <button class="btn btn-success" onclick="updateStock('${product.id}')">
                    <i class="fas fa-save"></i> Update
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

async function updateStock(productId) {
    const newStock = parseInt(document.getElementById(`stockInput-${productId}`).value);
    
    if(isNaN(newStock) || newStock < 0) {
        alert('Please enter a valid stock quantity');
        return;
    }

    try {
        await db.collection('products').doc(productId).update({
            stock: newStock,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        document.getElementById(`stock-${productId}`).textContent = newStock;
        alert('Stock updated successfully!');
        
        // Update local data
        const product = products.find(p => p.id === productId);
        if(product) {
            product.stock = newStock;
        }
    } catch(error) {
        console.error('Error updating stock:', error);
        alert('Error updating stock. Please try again.');
    }
}

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

