// Firebase Integration - Replaces Shopify
// Global variables
let allProducts = [];
let filteredProducts = [];
let currentCategory = 'all';
let searchQuery = '';

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
    // Check if Firebase is available
    if (!window.firebaseProducts) {
        console.error('❌ Firebase Products service not found');
        showError('Firebase configuration error. Please check your setup.');
        return;
    }
    
    loadProducts();
    initializeSearch();
    initializeCategories();
});

// Test Firebase connection
async function testFirebaseConnection() {
    try {
        if (!window.firebaseProducts || !window.firebaseProducts.init()) {
            console.error('❌ Firebase not initialized');
            return false;
        }

        // Test by trying to read products
        const products = await window.firebaseProducts.getAllProducts(1);
        console.log('✅ Firebase connection test successful');
            return true;
    } catch (error) {
        console.error('❌ Firebase connection test failed:', error);
        return false;
    }
}

// Fetch all products from Firebase
async function loadProducts() {
    const productList = document.getElementById('product-list');
    if (!productList) {
        console.error('❌ Product list container not found');
        return;
    }

    // Show loading state
    showLoadingState();

    try {
        // First test the connection
        const connectionTest = await testFirebaseConnection();
        if (!connectionTest) {
            showError('Failed to connect to Firebase. Please check your configuration.');
            return;
        }

        console.log('🔄 Loading products from Firebase...');
        
        // Load products from Firebase
        allProducts = await window.firebaseProducts.getAllProducts(50);
        
        console.log(`✅ Loaded ${allProducts.length} products from Firebase`);
        
        // Transform products to match expected format
        allProducts = allProducts.map(product => window.firebaseProducts.transformProduct(product));
        
        // Apply initial filtering
        filteredProducts = [...allProducts];
        
        // Display products
        displayProducts();
        
        // Update categories
        updateCategories();
        
        // Hide loading state
        hideLoadingState();
        
    } catch (error) {
        console.error('❌ Error loading products from Firebase:', error);
            showError('Failed to load products. Please try again later.');
        hideLoadingState();
    }
}

// Display products in the grid
function displayProducts() {
    const productList = document.getElementById('product-list');
    if (!productList) return;

    if (filteredProducts.length === 0) {
        productList.innerHTML = `
            <div class="col-span-full text-center py-12">
                <div class="text-gray-500">
                    <i class="fas fa-box text-4xl mb-4"></i>
                    <h3 class="text-lg font-medium mb-2">No products found</h3>
                    <p>Try adjusting your search or category filter.</p>
                </div>
            </div>
        `;
        return;
    }

    productList.innerHTML = filteredProducts.map(product => `
        <div class="product-card bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
            <div class="relative">
                <img src="${product.images && product.images.length > 0 ? product.images[0] : 'https://via.placeholder.com/300x300?text=No+Image'}" 
                     alt="${product.title || product.name}" 
                     class="w-full h-48 object-cover">
                ${product.compareAtPrice && parseFloat(product.compareAtPrice) > parseFloat(product.price) ? 
                    `<div class="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-sm font-medium">
                        ${Math.round(((parseFloat(product.compareAtPrice) - parseFloat(product.price)) / parseFloat(product.compareAtPrice)) * 100)}% OFF
                    </div>` : ''
                }
            </div>
            <div class="p-4">
                <h3 class="text-lg font-semibold text-gray-900 mb-2">${product.title || product.name}</h3>
                <p class="text-gray-600 text-sm mb-3 line-clamp-2">${product.description || ''}</p>
                <div class="flex items-center justify-between mb-3">
                    <div class="flex items-center space-x-2">
                        <span class="text-xl font-bold text-primary-600">${window.firebaseProducts.formatPrice(product.price)}</span>
                        ${product.compareAtPrice && parseFloat(product.compareAtPrice) > parseFloat(product.price) ? 
                            `<span class="text-sm text-gray-500 line-through">${window.firebaseProducts.formatPrice(product.compareAtPrice)}</span>` : ''
                        }
                    </div>
                    <span class="text-sm text-gray-500">${product.category || 'Uncategorized'}</span>
                </div>
                <div class="flex space-x-2">
                    <button onclick="viewProduct('${product.id}')" 
                            class="flex-1 bg-primary-600 text-white py-2 px-4 rounded-lg hover:bg-primary-700 transition-colors">
                        View Details
                    </button>
                    <button onclick="addToCart('${product.id}')" 
                            class="bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors">
                        <i class="fas fa-cart-plus"></i>
                        </button>
                    </div>
                </div>
            </div>
    `).join('');
}

// Initialize categories
function initializeCategories() {
    const categoryContainer = document.getElementById('category-filters');
    if (!categoryContainer) return;
    
    // Default categories
    const defaultCategories = [
        { id: 'all', name: 'All Products' },
        { id: 'smartphone', name: 'Smartphones' },
        { id: 'tablet', name: 'Tablets' },
        { id: 'laptop', name: 'Laptops' },
        { id: 'accessory', name: 'Accessories' }
    ];
    
    categoryContainer.innerHTML = defaultCategories.map(category => `
        <button onclick="filterByCategory('${category.id}')" 
                class="category-btn px-4 py-2 rounded-lg transition-colors ${category.id === 'all' ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}">
            ${category.name}
        </button>
    `).join('');
}

// Update categories based on available products
function updateCategories() {
    const categories = new Set();
    allProducts.forEach(product => {
        if (product.category) {
            categories.add(product.category);
        }
    });
    
    const categoryContainer = document.getElementById('category-filters');
    if (!categoryContainer) return;
    
    const categoryList = [
        { id: 'all', name: 'All Products' },
        ...Array.from(categories).map(cat => ({ id: cat.toLowerCase(), name: cat }))
    ];
    
    categoryContainer.innerHTML = categoryList.map(category => `
        <button onclick="filterByCategory('${category.id}')" 
                class="category-btn px-4 py-2 rounded-lg transition-colors ${category.id === currentCategory ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}">
            ${category.name}
        </button>
    `).join('');
}

// Filter products by category
function filterByCategory(category) {
    currentCategory = category;
    
    // Update category button styles
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.classList.remove('bg-primary-600', 'text-white');
        btn.classList.add('bg-gray-200', 'text-gray-700');
    });
    
    event.target.classList.remove('bg-gray-200', 'text-gray-700');
    event.target.classList.add('bg-primary-600', 'text-white');
    
    // Apply filters
    applyFilters();
}

// Initialize search functionality
function initializeSearch() {
    const searchInput = document.getElementById('search-input');
    if (!searchInput) return;
    
    searchInput.addEventListener('input', function() {
        searchQuery = this.value.toLowerCase();
        applyFilters();
    });
}

// Apply all filters (category + search)
function applyFilters() {
    filteredProducts = allProducts.filter(product => {
        const matchesCategory = currentCategory === 'all' || 
                               (product.category && product.category.toLowerCase() === currentCategory);
        
        const matchesSearch = searchQuery === '' || 
                             (product.title && product.title.toLowerCase().includes(searchQuery)) ||
                             (product.name && product.name.toLowerCase().includes(searchQuery)) ||
                             (product.description && product.description.toLowerCase().includes(searchQuery));
        
        return matchesCategory && matchesSearch;
    });
    
    displayProducts();
}

// View product details
function viewProduct(productId) {
    // Navigate to product detail page
    window.location.href = `product-in.html?id=${productId}`;
}

// Add to cart functionality
function addToCart(productId) {
    // Implement cart functionality here
    console.log('Adding product to cart:', productId);
    // You can implement a cart system or redirect to checkout
}

// Show loading state
function showLoadingState() {
    const productList = document.getElementById('product-list');
    if (productList) {
        productList.innerHTML = `
            <div class="col-span-full text-center py-12">
                <div class="loading-spinner inline-block w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
                <p class="mt-4 text-gray-600">Loading products...</p>
            </div>
        `;
    }
}

// Hide loading state
function hideLoadingState() {
    // Loading state is hidden when products are displayed
}

// Show error message
function showError(message) {
    const productList = document.getElementById('product-list');
    if (productList) {
    productList.innerHTML = `
        <div class="col-span-full text-center py-12">
                <div class="text-red-500">
                <i class="fas fa-exclamation-triangle text-4xl mb-4"></i>
                    <h3 class="text-lg font-medium mb-2">Error</h3>
                    <p>${message}</p>
            </div>
        </div>
    `;
}
}

// Global functions for inline event handlers
window.filterByCategory = filterByCategory;
window.viewProduct = viewProduct;
window.addToCart = addToCart;
