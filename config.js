// Configuration file for DH Phone application

window.config = {
    // EmailJS configuration (optional)
    emailjs: {
        publicKey: 'your-emailjs-public-key-here'
    },
    
    // Application settings
    app: {
        name: 'DH Phone',
        version: '1.0.0',
        defaultLanguage: 'ar'
    },
    
    // Product settings
    products: {
        defaultCurrency: 'DZD',
        itemsPerPage: 12,
        maxRelatedProducts: 4
    },
    
    // Delivery settings
    delivery: {
        defaultWilaya: 'Oran',
        maxDeliveryDistance: 100,
        deliveryTimeRange: '2-4 أيام عمل'
    }
};

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = window.config;
} 
