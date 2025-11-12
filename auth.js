// Authentication Functions
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const registerLink = document.getElementById('registerLink');
    const backToLogin = document.getElementById('backToLogin');
    const registerForm = document.getElementById('registerForm');
    const loginFormContainer = document.querySelector('.login-form');
    const togglePassword = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('password');
    const errorMessage = document.getElementById('errorMessage');

    // Toggle password visibility
    if(togglePassword) {
        togglePassword.addEventListener('click', function() {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            this.querySelector('i').classList.toggle('fa-eye');
            this.querySelector('i').classList.toggle('fa-eye-slash');
        });
    }

    // Switch between login and register forms
    if(registerLink) {
        registerLink.addEventListener('click', function(e) {
            e.preventDefault();
            loginFormContainer.style.display = 'none';
            registerForm.style.display = 'block';
        });
    }

    if(backToLogin) {
        backToLogin.addEventListener('click', function(e) {
            e.preventDefault();
            registerForm.style.display = 'none';
            loginFormContainer.style.display = 'block';
        });
    }

    // Login Form
    if(loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            
            if(!username || !password) {
                showError('Please fill in all fields');
                return;
            }

            try {
                // Check if username and password are "admin" - redirect to seller page
                if(username.toLowerCase() === 'admin' && password === 'admin') {
                    localStorage.setItem('currentUser', JSON.stringify({
                        id: 'admin',
                        username: 'admin',
                        type: 'seller'
                    }));
                    window.location.href = 'seller.html';
                    return;
                }

                // Check if user exists in Firestore
                const userDoc = await db.collection('users').where('username', '==', username).limit(1).get();
                
                if(userDoc.empty) {
                    showError('Invalid username or password');
                    return;
                }

                const userData = userDoc.docs[0].data();
                
                // Simple password check (in production, use Firebase Auth)
                if(userData.password !== password) {
                    showError('Invalid username or password');
                    return;
                }

                // Store user session
                localStorage.setItem('currentUser', JSON.stringify({
                    id: userDoc.docs[0].id,
                    username: userData.username,
                    type: userData.type
                }));

                // Redirect based on user type (all registered users are buyers)
                window.location.href = 'buyer.html';

            } catch(error) {
                console.error('Login error:', error);
                showError('An error occurred. Please try again.');
            }
        });
    }

    // Signup Form
    if(signupForm) {
        signupForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const username = document.getElementById('regUsername').value.trim();
            const password = document.getElementById('regPassword').value;

            if(!username || !password) {
                showError('Please fill in all fields');
                return;
            }

            // Prevent registering as admin
            if(username.toLowerCase() === 'admin') {
                showError('This username is reserved');
                return;
            }

            try {
                // Ensure db is available
                if(typeof db === 'undefined') {
                    showError('Database not initialized. Please refresh the page.');
                    console.error('Firebase db is not defined');
                    return;
                }

                // Check if username already exists
                const existingUser = await db.collection('users').where('username', '==', username).limit(1).get();
                
                if(!existingUser.empty) {
                    showError('Username already exists');
                    return;
                }

                // Create new user - all registered users are buyers by default
                const userRef = await db.collection('users').add({
                    username: username,
                    password: password, // In production, hash this
                    type: 'buyer', // All new registrations are buyers
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });

                console.log('User registered successfully:', userRef.id);
                showError('Account created successfully! Please login.', 'success');
                
                // Switch to login form after 2 seconds
                setTimeout(() => {
                    registerForm.style.display = 'none';
                    loginFormContainer.style.display = 'block';
                    signupForm.reset();
                }, 2000);

            } catch(error) {
                console.error('Signup error:', error);
                console.error('Error details:', error.message, error.code);
                let errorMsg = 'An error occurred. ';
                if(error.code === 'permission-denied') {
                    errorMsg += 'Please check Firestore security rules.';
                } else if(error.message) {
                    errorMsg += error.message;
                } else {
                    errorMsg += 'Please check console for details.';
                }
                showError(errorMsg);
            }
        });
    }

    function showError(message, type = 'error') {
        errorMessage.textContent = message;
        errorMessage.className = 'error-message';
        if(type === 'success') {
            errorMessage.style.background = '#e8f5e9';
            errorMessage.style.color = '#4caf50';
        } else {
            errorMessage.style.background = '#fee';
            errorMessage.style.color = '#f44336';
        }
        errorMessage.classList.add('show');
        
        setTimeout(() => {
            errorMessage.classList.remove('show');
        }, 5000);
    }

    // Check if user is already logged in
    const currentUser = localStorage.getItem('currentUser');
    if(currentUser) {
        const user = JSON.parse(currentUser);
        if(user.type === 'seller') {
            window.location.href = 'seller.html';
        } else {
            window.location.href = 'buyer.html';
        }
    }
});

