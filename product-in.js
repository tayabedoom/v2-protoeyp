// Firebase Product Detail Integration - Replaces Shopify

// Global variables
let currentProduct = null;
let relatedProducts = [];

// Initialize the page
document.addEventListener('DOMContentLoaded', function() {
    // Try to initialize Firebase with retries
    initializeWithRetry();
});

// Initialize Firebase with retry mechanism
function initializeWithRetry(maxRetries = 3, delay = 300) {
    let retryCount = 0;
    
    function tryInitialize() {
        // Check if Firebase is available
        if (!window.firebaseProducts) {
            if (retryCount < maxRetries) {
                retryCount++;
                setTimeout(tryInitialize, delay);
                return;
            } else {
                showError('Firebase configuration error. Please check your setup.');
                return;
            }
        }
        
        // Check if Firebase database is initialized
        if (!window.db) {
            if (retryCount < maxRetries) {
                retryCount++;
                setTimeout(tryInitialize, delay);
                return;
            } else {
                showError('Firebase database not initialized. Please wait and refresh the page.');
                return;
            }
        }
        
        // Initialize EmailJS if available
        if (window.config && window.config.emailjs && window.config.emailjs.publicKey && window.config.emailjs.publicKey !== 'your-emailjs-public-key-here') {
            emailjs.init(window.config.emailjs.publicKey);
        }
        
        // Load product data
        loadProductData();
    }
    
    tryInitialize();
}

// Load product data from URL parameters
async function loadProductData() {
    try {
        
        // Get product ID from URL parameters
        const urlParams = new URLSearchParams(window.location.search);
        const productId = urlParams.get('id');
        const productHandle = urlParams.get('handle');
        
        if (!productId && !productHandle) {
            showError('No product ID or handle provided in URL. Please check the URL and try again.');
            return;
        }
        
        let product;
        
        if (productId) {
            // Load by ID
            product = await window.firebaseProducts.getProductById(productId);
        } else if (productHandle) {
            // Load by handle
            product = await window.firebaseProducts.getProductByHandle(productHandle);
        }
        
        if (!product) {
            showError('Product not found in database. Please check the product ID or handle.');
            return;
        }
        
        // Transform product to match expected format
        currentProduct = window.firebaseProducts.transformProduct(product);
        
        // Display product
        displayProduct(currentProduct);
        
        // Load related products
        loadRelatedProducts();
        
    } catch (error) {
        console.error('❌ Error loading product from Firebase:', error);
        console.error('❌ Error details:', {
            message: error.message,
            stack: error.stack,
            name: error.name
        });
        showError('Failed to load product. Please try again later. Error: ' + error.message);
    }
}

// Display product details
function displayProduct(product) {
    
    if (!product) {
        console.error('❌ No product provided to displayProduct');
        return;
    }
    
    // Update page title
    document.title = `${product.title || product.name} - DH Phone`;
    
    // Update product images
    updateProductImages(product);
    
    // Update product information
    updateProductInfo(product);
    
    // Update product features
    updateProductFeatures(product);
    
    // Update product specifications
    updateProductSpecifications(product);
    
    // Update product description
    updateProductDescription(product);
    
    // Update Meta tags for SEO
    updateMetaTags(product);
    
    // Track product view
    trackProductView(product);
    
}

// Update product images
function updateProductImages(product) {
    const mainImage = document.getElementById('main-image');
    const thumbnailsContainer = document.getElementById('thumbnails');
    
    if (mainImage && product.images && product.images.length > 0) {
        mainImage.src = product.images[0];
        mainImage.alt = product.title || product.name;
        mainImage.classList.remove('skeleton');
    }
    
    if (thumbnailsContainer && product.images && product.images.length > 1) {
        thumbnailsContainer.innerHTML = product.images.map((image, index) => `
            <img src="${image}" alt="${product.title || product.name}" 
                 class="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 object-cover rounded-lg sm:rounded-xl flex-shrink-0 cursor-pointer hover:opacity-75 transition-opacity ${index === 0 ? 'active' : ''}"
                 onclick="updateMainImage('${image}', ${index})">
        `).join('');
    } else if (thumbnailsContainer) {
        thumbnailsContainer.innerHTML = '';
    }
}

// Update main product image
function updateMainImage(imageSrc, index = 0) {
    const mainImage = document.getElementById('main-image');
    if (mainImage) {
        mainImage.src = imageSrc;
    }
    
    // Update active thumbnail
    const thumbnails = document.querySelectorAll('#thumbnails img');
    thumbnails.forEach((thumb, i) => {
        if (i === index) {
            thumb.classList.add('active');
        } else {
            thumb.classList.remove('active');
        }
    });
}



// Update product information
function updateProductInfo(product) {
    // Product title
    const titleElement = document.getElementById('product-title');
    if (titleElement) {
        titleElement.textContent = product.title || product.name;
        titleElement.classList.remove('skeleton');
    }
    
    // Product price
    const priceElement = document.getElementById('product-price');
    if (priceElement) {
        const formattedPrice = window.firebaseProducts ? window.firebaseProducts.formatPrice(product.price) : `DZD ${product.price}`;
        priceElement.textContent = formattedPrice;
        priceElement.classList.remove('skeleton');
    }
    
    // Stock status
    const stockElement = document.getElementById('stock-indicator');
    if (stockElement) {
        const isAvailable = product.available !== false;
        const stockText = isAvailable ? 'متوفر' : 'غير متوفر';
        const stockColor = isAvailable ? 'text-green-600' : 'text-red-600';
        const stockIcon = isAvailable ? 'fas fa-check-circle' : 'fas fa-times-circle';
        
        stockElement.innerHTML = `
            <i class="${stockIcon} text-xs mr-2 ${stockColor}"></i>
            <span class="text-xs sm:text-sm font-medium">${stockText}</span>
        `;
        stockElement.classList.remove('skeleton');
    }
}

// Update product features
function updateProductFeatures(product) {
    const featuresContainer = document.getElementById('features-content');
    const featuresLoading = document.getElementById('features-loading');
    
    if (!featuresContainer) return;
    
    // Hide loading indicator
    if (featuresLoading) {
        featuresLoading.style.display = 'none';
    }
    
    if (product.features && product.features.length > 0) {
        featuresContainer.innerHTML = product.features.map(feature => {
            // Handle both string features and object features
            let featureText, featureIcon;
            
            if (typeof feature === 'string') {
                featureText = feature;
                featureIcon = 'fas fa-check';
            } else if (typeof feature === 'object' && feature !== null) {
                featureText = feature.text || feature.name || 'ميزة';
                featureIcon = feature.icon || 'fas fa-star';
            } else {
                featureText = 'ميزة';
                featureIcon = 'fas fa-star';
            }
            
            return `
                <li class="flex items-start space-x-6 rtl:space-x-reverse p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div class="w-10 h-10 bg-green-100 dark:bg-green-900/20 rounded-lg flex-shrink-0 ml-3 rtl:ml-0 rtl:mr-3 flex items-center justify-center">
                        <i class="${featureIcon} text-green-600 dark:text-green-400"></i>
                    </div>
                    <div class="flex-1">
                        <p class="text-gray-900 dark:text-white font-medium">${featureText}</p>
                    </div>
                </li>
            `;
        }).join('');
    } else {
        // Generate default features based on product type
        const defaultFeatures = generateDefaultFeatures(product);
        featuresContainer.innerHTML = defaultFeatures.map(feature => `
            <li class="flex items-start space-x-6 rtl:space-x-reverse p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                <div class="w-10 h-10 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex-shrink-0 ml-3 rtl:ml-0 rtl:mr-3 flex items-center justify-center">
                    <i class="fas fa-star text-blue-600 dark:text-blue-400"></i>
                </div>
                <div class="flex-1">
                    <p class="text-gray-900 dark:text-white font-medium">${feature}</p>
                </div>
            </li>
        `).join('');
    }
}

// Generate default features based on product type
function generateDefaultFeatures(product) {
    const category = product.category || product.productType || '';
    const title = product.title || product.name || '';
    
    const defaultFeatures = [
        'جودة عالية وضمان المصنع',
        'توصيل سريع وموثوق',
        'خدمة عملاء 24/7',
        'أسعار تنافسية'
    ];
    
    // Add category-specific features
    if (category.toLowerCase().includes('smartphone') || title.toLowerCase().includes('iphone') || title.toLowerCase().includes('samsung')) {
        defaultFeatures.unshift('كاميرا عالية الدقة');
        defaultFeatures.unshift('بطارية طويلة المدى');
        defaultFeatures.unshift('شاشة عالية الجودة');
    } else if (category.toLowerCase().includes('tablet')) {
        defaultFeatures.unshift('شاشة كبيرة وواضحة');
        defaultFeatures.unshift('أداء قوي');
        defaultFeatures.unshift('تصميم أنيق');
    } else if (category.toLowerCase().includes('accessory')) {
        defaultFeatures.unshift('متوافق مع جميع الأجهزة');
        defaultFeatures.unshift('تصميم مريح');
        defaultFeatures.unshift('جودة عالية');
    }
    
    return defaultFeatures.slice(0, 6); // Limit to 6 features
}

// Update product specifications
function updateProductSpecifications(product) {
    const specsContainer = document.getElementById('specifications-content');
    const specsLoading = document.getElementById('specs-loading');
    
    if (!specsContainer) return;
    
    // Hide loading indicator
    if (specsLoading) {
        specsLoading.style.display = 'none';
    }
    
    if (product.specifications && product.specifications.length > 0) {
        specsContainer.innerHTML = product.specifications.map(spec => `
            <div class="flex justify-between py-3 border-b border-gray-200 dark:border-gray-700">
                <span class="font-medium text-gray-900 dark:text-white">${spec.name || spec.category}</span>
                <span class="text-gray-600 dark:text-gray-300">${spec.value}</span>
                </div>
        `).join('');
    } else {
        // Generate default specifications based on product type
        const defaultSpecs = generateDefaultSpecifications(product);
        specsContainer.innerHTML = defaultSpecs.map(spec => `
            <div class="flex justify-between py-3 border-b border-gray-200 dark:border-gray-700">
                <span class="font-medium text-gray-900 dark:text-white">${spec.name}</span>
                <span class="text-gray-600 dark:text-gray-300">${spec.value}</span>
            </div>
        `).join('');
    }
}

// Update product description
function updateProductDescription(product) {
    const descriptionContainer = document.getElementById('description-content');
    
    if (!descriptionContainer) {
        console.error('❌ Description container not found');
        return;
    }
    
    if (product.description && product.description.trim() !== '') {
        // If description is HTML, use it directly; otherwise, create paragraphs
        if (product.descriptionHtml && product.descriptionHtml.includes('<')) {
            descriptionContainer.innerHTML = product.descriptionHtml;
        } else {
            // Split description into paragraphs and format them
            const paragraphs = product.description.split('\n\n').filter(p => p.trim() !== '');
            if (paragraphs.length > 0) {
                descriptionContainer.innerHTML = paragraphs.map(paragraph => 
                    `<p class="mb-4">${paragraph.trim()}</p>`
                ).join('');
            } else {
                // Single paragraph
                descriptionContainer.innerHTML = `<p>${product.description}</p>`;
            }
        }
    } else {
        // Generate default description based on product type
        const defaultDescription = generateDefaultDescription(product);
        descriptionContainer.innerHTML = `<p>${defaultDescription}</p>`;
    }
    
}

// Generate default description based on product type
function generateDefaultDescription(product) {
    const category = product.category || product.productType || '';
    const title = product.title || product.name || '';
    
    if (category.toLowerCase().includes('smartphone') || title.toLowerCase().includes('iphone') || title.toLowerCase().includes('samsung')) {
        return 'هاتف ذكي عالي الجودة مع أحدث التقنيات والمواصفات. يتميز بتصميم أنيق وأداء قوي وكاميرا عالية الدقة. مناسب لجميع احتياجاتك اليومية من التواصل والترفيه والعمل.';
    } else if (category.toLowerCase().includes('tablet')) {
        return 'جهاز لوحي متطور مع شاشة كبيرة وواضحة وأداء قوي. مثالي للعمل والدراسة والترفيه. يتميز بتصميم خفيف وسهل الحمل مع بطارية طويلة المدى.';
    } else if (category.toLowerCase().includes('accessory')) {
        return 'ملحق عالي الجودة ومتوافق مع جميع الأجهزة. مصمم لتحسين تجربة استخدامك وتوفير الراحة والأمان. مناسب للاستخدام اليومي والطويل المدى.';
    } else {
        return 'منتج عالي الجودة من DH Phone مع ضمان المصنع وخدمة عملاء ممتازة. يتميز بالجودة العالية والأسعار التنافسية والتوصيل السريع لجميع الولايات.';
    }
}

// Generate default specifications based on product type
function generateDefaultSpecifications(product) {
    const category = product.category || product.productType || '';
    const title = product.title || product.name || '';
    
    const defaultSpecs = [
        { name: 'الضمان', value: 'ضمان المصنع' },
        { name: 'التوصيل', value: 'متوفر لجميع الولايات' },
        { name: 'الدفع', value: 'عند الاستلام' }
    ];
    
    // Add category-specific specifications
    if (category.toLowerCase().includes('smartphone') || title.toLowerCase().includes('iphone') || title.toLowerCase().includes('samsung')) {
        defaultSpecs.unshift({ name: 'نوع الجهاز', value: 'هاتف ذكي' });
        defaultSpecs.unshift({ name: 'نظام التشغيل', value: 'iOS / Android' });
        defaultSpecs.unshift({ name: 'الشاشة', value: 'OLED / LCD' });
    } else if (category.toLowerCase().includes('tablet')) {
        defaultSpecs.unshift({ name: 'نوع الجهاز', value: 'جهاز لوحي' });
        defaultSpecs.unshift({ name: 'نظام التشغيل', value: 'iOS / Android' });
        defaultSpecs.unshift({ name: 'الشاشة', value: 'شاشة كبيرة' });
    } else if (category.toLowerCase().includes('accessory')) {
        defaultSpecs.unshift({ name: 'نوع المنتج', value: 'ملحق' });
        defaultSpecs.unshift({ name: 'التوافق', value: 'متوافق مع جميع الأجهزة' });
        defaultSpecs.unshift({ name: 'المادة', value: 'جودة عالية' });
    }
    
    return defaultSpecs;
}

// Load related products
async function loadRelatedProducts() {
    if (!currentProduct) return;
    
    try {
        
        // Get products in the same category
        const category = currentProduct.category || currentProduct.productType;
        if (category) {
            relatedProducts = await window.firebaseProducts.getProductsByCategory(category, 4);
        } else {
            // Fallback to getting featured products
            relatedProducts = await window.firebaseProducts.getFeaturedProducts(4);
        }
        
        // Filter out the current product
        relatedProducts = relatedProducts.filter(p => p.id !== currentProduct.id);
        
        // Display related products
        displayRelatedProducts();
        
    } catch (error) {
        console.error('❌ Error loading related products:', error);
    }
}

// Display related products
function displayRelatedProducts() {
    const relatedContainer = document.querySelector('.grid.grid-cols-1.sm\\:grid-cols-2.lg\\:grid-cols-4');
    if (!relatedContainer) return;
    
    if (relatedProducts.length === 0) {
        relatedContainer.innerHTML = `
            <div class="col-span-full text-center py-8 text-gray-500">
                <p>لا توجد منتجات ذات صلة</p>
            </div>
        `;
        return;
    }
    
    relatedContainer.innerHTML = relatedProducts.map(product => `
        <div class="product-card bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
            <div class="relative">
                <img src="${product.images && product.images.length > 0 ? product.images[0] : 'https://placehold.co/400x300?text=Product'}" 
                     alt="${product.title || product.name}" 
                     class="w-full h-48 object-cover">
                <div class="absolute top-2 right-2 bg-blue-600 text-white px-2 py-1 rounded-full text-xs">
                    ${product.category || 'General'}
                </div>
            </div>
            <div class="p-6">
                <h3 class="text-lg font-semibold mb-2 text-gray-900 dark:text-white">${product.title || product.name}</h3>
                
                <div class="flex justify-between items-center">
                    <span class="text-2xl font-bold text-blue-600 dark:text-blue-400">${window.firebaseProducts ? window.firebaseProducts.formatPrice(product.price) : `DZD ${product.price}`}</span>
                    <button onclick="viewProduct('${product.id}')" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-300 transform hover:scale-105 shadow-md hover:shadow-lg">
                        عرض التفاصيل
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Update meta tags for SEO
function updateMetaTags(product) {
    // Update meta title
    const metaTitle = document.querySelector('meta[property="og:title"]');
    if (metaTitle) {
        metaTitle.setAttribute('content', product.title || product.name);
    }
    
    // Update meta description
    const metaDescription = document.querySelector('meta[property="og:description"]');
    if (metaDescription) {
        metaDescription.setAttribute('content', product.description || '');
    }
    
    // Update meta image
    const metaImage = document.querySelector('meta[property="og:image"]');
    if (metaImage && product.images && product.images.length > 0) {
        metaImage.setAttribute('content', product.images[0]);
    }
}

// Track product view
function trackProductView(product) {
    // Track with Meta Pixel if available
    if (window.FacebookPixel && window.FacebookPixel.trackViewContent) {
        window.FacebookPixel.trackViewContent(
            product.id, 
            product.title || product.name, 
            parseFloat(product.price), 
            'USD'
        );
    }
}

// View product (navigate to product detail)
function viewProduct(productId) {
    window.location.href = `product-in.html?id=${productId}`;
}

// Add to cart functionality
function addToCart(productId) {
    // Implement cart functionality here
    console.log('Adding product to cart:', productId);
    // You can implement a cart system or redirect to checkout
}

// Show error message
function showError(message) {
    const productContainer = document.getElementById('product-container');
    if (productContainer) {
        productContainer.innerHTML = `
            <div class="col-span-full text-center py-12">
                <div class="max-w-md mx-auto">
                    <i class="fas fa-exclamation-triangle text-6xl text-red-400 mb-6"></i>
                    <h3 class="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-4">خطأ في تحميل المنتج</h3>
                    <p class="text-gray-600 dark:text-gray-400 mb-6">${message}</p>
                    <div class="space-y-4">
                        <button onclick="location.reload()" class="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors">
                            <i class="fas fa-redo ml-2"></i>
                            إعادة المحاولة
                        </button>
                        <br>
                        <a href="porduct.html" class="inline-block bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors">
                            <i class="fas fa-arrow-left ml-2"></i>
                            العودة للمنتجات
                        </a>
                    </div>
                </div>
            </div>
        `;
    }
}

// Global functions for inline event handlers
window.viewProduct = viewProduct;
window.addToCart = addToCart;
window.updateMainImage = updateMainImage;

// Tab switching functionality
function switchTab(tabName) {
    
    // Hide all tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => {
        content.classList.add('hidden');
    });
    
    // Remove active class from all tab buttons
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(button => {
        button.classList.remove('active');
    });
    
    // Show selected tab content
    const selectedContent = document.getElementById(tabName);
    if (selectedContent) {
        selectedContent.classList.remove('hidden');
    } else {
        console.error('❌ Tab content not found:', tabName);
    }
    
    // Add active class to clicked button
    const clickedButton = document.querySelector(`[data-tab="${tabName}"]`);
    if (clickedButton) {
        clickedButton.classList.add('active');
    } else {
        console.error('❌ Tab button not found:', tabName);
    }
    
}

// Modal functions
function openOrderForm() {
    const modal = document.getElementById('order-modal');
    const modalContent = document.getElementById('modal-content');
    
    if (modal && modalContent) {
        modal.classList.remove('hidden');
        setTimeout(() => {
            modalContent.classList.remove('scale-95', 'opacity-0');
            modalContent.classList.add('scale-100', 'opacity-100');
        }, 10);
    }
}

function closeOrderForm() {
    const modal = document.getElementById('order-modal');
    const modalContent = document.getElementById('modal-content');
    
    if (modal && modalContent) {
        modalContent.classList.remove('scale-100', 'opacity-100');
        modalContent.classList.add('scale-95', 'opacity-0');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    }
}

function closeSuccessAlert() {
    const alert = document.getElementById('success-alert');
    const alertContent = document.getElementById('success-alert-content');
    
    if (alert && alertContent) {
        alertContent.classList.remove('scale-100', 'opacity-100');
        alertContent.classList.add('scale-95', 'opacity-0');
        setTimeout(() => {
            alert.classList.add('hidden');
        }, 300);
    }
}

// Dark mode functionality
function initializeDarkMode() {
    const darkModeToggle = document.getElementById('dark-mode-toggle');
    if (darkModeToggle) {
        darkModeToggle.addEventListener('click', () => {
            document.documentElement.classList.toggle('dark');
            const isDark = document.documentElement.classList.contains('dark');
            localStorage.setItem('theme', isDark ? 'dark' : 'light');
        });
    }
    
    // Set initial theme
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
    }
}

// Export functions globally
window.switchTab = switchTab;
window.openOrderForm = openOrderForm;
window.closeOrderForm = closeOrderForm;
window.closeSuccessAlert = closeSuccessAlert; 


