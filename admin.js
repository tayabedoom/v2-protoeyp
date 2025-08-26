// Admin Page JavaScript - Firebase Product Management

// Global variables
let products = [];
let selectedProduct = null;
let editingProductId = null;

// DOM elements
let addNewProductBtn, refreshProductsBtn, importSampleProductsBtn, productsContainer;
let productModal, productForm, closeProductModalBtn, cancelProductBtn;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    initializeElements();
    setupEventListeners();
    loadProducts();
    updateDashboardStats();
});

// Initialize DOM elements
function initializeElements() {
    addNewProductBtn = document.getElementById('add-new-product');
    refreshProductsBtn = document.getElementById('refresh-products');
    importSampleProductsBtn = document.getElementById('import-sample-products');
    productsContainer = document.getElementById('products-container');
    productModal = document.getElementById('product-modal');
    productForm = document.getElementById('product-form');
    closeProductModalBtn = document.getElementById('close-product-modal');
    cancelProductBtn = document.getElementById('cancel-product');
}

// Setup event listeners
function setupEventListeners() {
    if (addNewProductBtn) {
        addNewProductBtn.addEventListener('click', () => {
            editingProductId = null;
            // Note: product-modal-title doesn't exist in current HTML
            // document.getElementById('product-modal-title').textContent = 'Add New Product';
            if (productForm) productForm.reset();
            clearProductFeaturesAndSpecs();
            if (productModal) productModal.classList.remove('hidden');
        });
    }

    if (closeProductModalBtn) {
        closeProductModalBtn.addEventListener('click', () => {
            if (productModal) productModal.classList.add('hidden');
        });
    }

    if (cancelProductBtn) {
        cancelProductBtn.addEventListener('click', () => {
            if (productModal) productModal.classList.add('hidden');
        });
    }

    if (refreshProductsBtn) {
        refreshProductsBtn.addEventListener('click', loadProducts);
    }

    if (importSampleProductsBtn) {
        importSampleProductsBtn.addEventListener('click', importSampleProducts);
    }

    if (productForm) {
        productForm.addEventListener('submit', handleProductSubmit);
    }

    // Note: These buttons don't exist in current HTML
    // if (addProductFeatureBtn) {
    //     addProductFeatureBtn.addEventListener('click', addProductFeature);
    // }

    // if (addProductSpecBtn) {
    //     addProductSpecBtn.addEventListener('click', addProductSpec);
    // }
}

// Load products from Firebase
async function loadProducts() {
    try {
        if (!window.firebaseProducts) {
            throw new Error('Firebase Products service not loaded');
        }

        const productsData = await window.firebaseProducts.getAllProducts();
        products = productsData;
        displayProducts();
        updateDashboardStats();
    } catch (error) {
        console.error('Error loading products:', error);
        showError('Failed to load products from Firebase');
    }
}

// Display products in the container
function displayProducts() {
    if (!productsContainer) return;
    
    if (!products || products.length === 0) {
        productsContainer.innerHTML = `
            <div class="text-center py-8 text-gray-500 dark:text-gray-400">
                <i class="fas fa-box text-4xl mb-4"></i>
                <p>No products found. Click "Add New Product" to get started.</p>
            </div>
        `;
        return;
    }

    productsContainer.innerHTML = products.map(product => `
        <div class="bg-white dark:bg-slate-800 rounded-lg shadow-md border border-gray-200 dark:border-slate-700 p-4">
            <div class="flex items-center justify-between">
                <div class="flex items-center space-x-4">
                    <div class="w-16 h-16 bg-gray-200 dark:bg-slate-600 rounded-lg flex items-center justify-center">
                        ${product.images && product.images.length > 0 ? 
                            `<img src="${product.images[0]}" alt="${product.title || product.name}" class="w-full h-full object-cover rounded-lg">` :
                            `<i class="fas fa-box text-2xl text-gray-400"></i>`
                        }
                    </div>
                    <div>
                        <h3 class="text-lg font-semibold text-gray-900 dark:text-white">${product.title || product.name}</h3>
                        <p class="text-sm text-gray-600 dark:text-gray-400">${product.category || 'Uncategorized'}</p>
                        <p class="text-lg font-bold text-primary-600">$${product.price}</p>
                    </div>
                </div>
                <div class="flex items-center space-x-2">
                    <button onclick="editProduct('${product.id}')" class="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
                        <i class="fas fa-edit mr-1"></i>Edit
                    </button>
                    <button onclick="deleteProduct('${product.id}')" class="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700">
                        <i class="fas fa-trash mr-1"></i>Delete
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Handle product form submission
async function handleProductSubmit(e) {
    e.preventDefault();
    
    try {
        // Get form elements with error checking
        const nameInput = document.getElementById('product-name');
        const priceInput = document.getElementById('product-price');
        const descriptionInput = document.getElementById('product-description');
        const categoryInput = document.getElementById('product-category');
        const stockInput = document.getElementById('product-stock');
        const imagesInput = document.getElementById('product-images');
        const featuresContainer = document.getElementById('features-container');
        const specsContainer = document.getElementById('specs-container');
        
        // Check if all required elements exist
        if (!nameInput || !priceInput || !descriptionInput) {
            showError('Form elements not found. Please refresh the page.');
            return;
        }
        
        // Collect form data with validation
        const productData = {
            title: nameInput.value.trim(),
            name: nameInput.value.trim(), // Keep both for compatibility
            price: parseFloat(priceInput.value) || 0,
            description: descriptionInput.value.trim(),
            category: categoryInput ? categoryInput.value : '',
            stock: stockInput ? (parseInt(stockInput.value) || 0) : 0,
            images: imagesInput ? imagesInput.value.split('\n').filter(url => url.trim()) : [],
            features: featuresContainer ? Array.from(featuresContainer.querySelectorAll('input')).map(input => input.value).filter(value => value.trim()) : [],
            specifications: []
        };
        
        // Validate required fields
        if (!productData.title) {
            showError('Product name is required');
            return;
        }
        
        if (!productData.price || productData.price <= 0) {
            showError('Valid price is required');
            return;
        }
        
        if (!productData.description) {
            showError('Product description is required');
            return;
        }
        
        // Collect specifications
        if (specsContainer) {
            const specInputs = specsContainer.querySelectorAll('.grid');
            specInputs.forEach(specDiv => {
                const inputs = specDiv.querySelectorAll('input');
                if (inputs.length >= 2 && inputs[0].value.trim() && inputs[1].value.trim()) {
                    productData.specifications.push({
                        name: inputs[0].value.trim(),
                        value: inputs[1].value.trim()
                    });
                }
            });
        }

        if (editingProductId) {
            await window.firebaseProducts.updateProduct(editingProductId, productData);
        } else {
            await window.firebaseProducts.addProduct(productData);
        }

        if (productModal) productModal.classList.add('hidden');
        loadProducts();
        showSuccess('Product saved successfully!');
    } catch (error) {
        console.error('Error saving product:', error);
        showError('Failed to save product: ' + error.message);
    }
}

// Add product feature
function addProductFeature() {
    const feature = prompt('Enter feature description:');
    if (feature && feature.trim()) {
        features.push(feature.trim());
        updateProductFeaturesList();
    }
}

// Add product specification
function addProductSpec() {
    const category = prompt('Enter specification category (e.g., Display, Processor):');
    const value = prompt('Enter specification value:');
    if (category && value && category.trim() && value.trim()) {
        specifications.push({
            name: category.trim(),
            value: value.trim()
        });
        updateProductSpecsList();
    }
}

// Update features and specs lists
function updateProductFeaturesList() {
    const featuresList = document.getElementById('product-features-list');
    if (!featuresList) return;
    
    if (features.length === 0) {
        featuresList.innerHTML = '<div class="text-sm text-gray-500 dark:text-gray-400 text-center py-4">No features added</div>';
    } else {
        featuresList.innerHTML = features.map((feature, index) => `
            <div class="flex items-center justify-between p-2 bg-gray-100 dark:bg-slate-600 rounded">
                <span class="text-sm">${feature}</span>
                <button type="button" onclick="removeProductFeature(${index})" class="text-red-600 hover:text-red-800">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `).join('');
    }
}

function updateProductSpecsList() {
    const specsList = document.getElementById('product-specs-list');
    if (!specsList) return;
    
    if (specifications.length === 0) {
        specsList.innerHTML = '<div class="text-sm text-gray-500 dark:text-gray-400 text-center py-4">No specifications added</div>';
    } else {
        specsList.innerHTML = specifications.map((spec, index) => `
            <div class="flex items-center justify-between p-2 bg-gray-100 dark:bg-slate-600 rounded">
                <span class="text-sm"><strong>${spec.name || spec.category}:</strong> ${spec.value}</span>
                <button type="button" onclick="removeProductSpec(${index})" class="text-red-600 hover:text-red-800">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `).join('');
    }
}

function clearProductFeaturesAndSpecs() {
    features = [];
    specifications = [];
    updateProductFeaturesList();
    updateProductSpecsList();
}

// Global functions for inline event handlers
window.editProduct = function(productId) {
    const product = products.find(p => p.id === productId);
    if (product) {
        editingProductId = productId;
        // Note: product-modal-title doesn't exist in current HTML
        // document.getElementById('product-modal-title').textContent = 'Edit Product';
        
        // Populate form fields with error checking
        const nameInput = document.getElementById('product-name');
        const priceInput = document.getElementById('product-price');
        const descriptionInput = document.getElementById('product-description');
        const categoryInput = document.getElementById('product-category');
        const stockInput = document.getElementById('product-stock');
        const imagesInput = document.getElementById('product-images');
        
        if (nameInput) nameInput.value = product.title || product.name || '';
        if (priceInput) priceInput.value = product.price || '';
        if (descriptionInput) descriptionInput.value = product.description || '';
        if (categoryInput) categoryInput.value = product.category || '';
        if (stockInput) stockInput.value = product.stock || '';
        if (imagesInput) imagesInput.value = (product.images || []).join('\n');
        
        features = product.features || [];
        specifications = product.specifications || [];
        updateProductFeaturesList();
        updateProductSpecsList();
        
        if (productModal) productModal.classList.remove('hidden');
    }
};

window.deleteProduct = async function(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        try {
            await window.firebaseProducts.deleteProduct(productId);
            loadProducts();
            showSuccess('Product deleted successfully!');
        } catch (error) {
            console.error('Error deleting product:', error);
            showError('Failed to delete product: ' + error.message);
        }
    }
};

window.removeProductFeature = function(index) {
    features.splice(index, 1);
    updateProductFeaturesList();
};

window.removeProductSpec = function(index) {
    specifications.splice(index, 1);
    updateProductSpecsList();
};

// Import sample products
async function importSampleProducts() {
    try {
        const sampleProducts = [
            {
                title: 'DH Phone Pro Max',
                name: 'DH Phone Pro Max',
                category: 'Smartphone',
                price: 999.00,
                description: 'The ultimate smartphone experience with cutting-edge technology and premium design.',
                images: [
                    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500&h=500&fit=crop',
                    'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=500&h=500&fit=crop'
                ],
                stock: 50,
                features: [
                    '6.7-inch OLED Display',
                    'A17 Pro Chip',
                    '48MP Camera System',
                    '5G Connectivity'
                ],
                specifications: [
                    { name: 'Display', value: '6.7-inch OLED' },
                    { name: 'Processor', value: 'A17 Pro Chip' },
                    { name: 'Storage', value: '256GB' },
                    { name: 'Battery', value: '4000mAh' }
                ]
            },
            {
                title: 'DH Phone Standard',
                name: 'DH Phone Standard',
                category: 'Smartphone',
                price: 699.00,
                description: 'Perfect balance of performance and affordability in a sleek design.',
                images: [
                    'https://images.unsplash.com/photo-1556656793-08538906a9f8?w=500&h=500&fit=crop'
                ],
                stock: 75,
                features: [
                    '6.1-inch LCD Display',
                    'A15 Bionic Chip',
                    '12MP Dual Camera',
                    '4G LTE'
                ],
                specifications: [
                    { name: 'Display', value: '6.1-inch LCD' },
                    { name: 'Processor', value: 'A15 Bionic' },
                    { name: 'Storage', value: '128GB' },
                    { name: 'Battery', value: '3000mAh' }
                ]
            }
        ];

        for (const product of sampleProducts) {
            await window.firebaseProducts.addProduct(product);
        }

        loadProducts();
        showSuccess('Sample products imported successfully!');
    } catch (error) {
        console.error('Error importing sample products:', error);
        showError('Failed to import sample products: ' + error.message);
    }
}

// Utility functions
function showError(message) {
    // You can implement a toast notification system here
    alert(message);
}

function showSuccess(message) {
    // You can implement a toast notification system here
    alert(message);
}

// Update dashboard stats
function updateDashboardStats() {
    const totalProductsElement = document.getElementById('total-products');
    if (totalProductsElement) {
        totalProductsElement.textContent = products.length;
    }
}

       // Check Firebase status
       async function checkFirebaseStatus() {
           const statusText = document.getElementById('firebase-status-text');
           const statusDiv = document.getElementById('firebase-status');
           
           if (!statusText || !statusDiv) return;
           
           try {
               if (window.db && window.collection && window.getDocs) {
                   // Test Firebase connection with a simple read operation
                   const testRef = window.collection(window.db, 'products');
                   const querySnapshot = await window.getDocs(testRef);
                   
                   statusText.textContent = 'Connected to testing-filed Firebase';
                   statusDiv.className = 'px-4 py-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg';
                   const icon = statusDiv.querySelector('i');
                   if (icon) icon.className = 'fas fa-circle text-green-600 dark:text-green-400 mr-2 text-xs';
                   const span = statusDiv.querySelector('span');
                   if (span) span.className = 'text-green-800 dark:text-green-200 text-sm';
               } else {
                   statusText.textContent = 'Not connected';
                   statusDiv.className = 'px-4 py-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg';
                   const icon = statusDiv.querySelector('i');
                   if (icon) icon.className = 'fas fa-circle text-yellow-600 dark:text-yellow-400 mr-2 text-xs';
                   const span = statusDiv.querySelector('span');
                   if (span) span.className = 'text-yellow-800 dark:text-yellow-200 text-sm';
               }
           } catch (error) {
               console.error('Firebase connection error:', error);
               statusText.textContent = 'Error connecting: ' + error.message;
               statusDiv.className = 'px-4 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg';
               const icon = statusDiv.querySelector('i');
               if (icon) icon.className = 'fas fa-circle text-red-600 dark:text-red-400 mr-2 text-xs';
               const span = statusDiv.querySelector('span');
               if (span) span.className = 'text-red-800 dark:text-red-200 text-sm';
           }
       }
