// Firebase Product Management Service
// This replaces Shopify functionality with Firebase Firestore

window.firebaseProducts = {
    // Initialize Firebase if not already done
    init() {
        if (!window.db) {
            return false;
        }
        return true;
    },

    // Add a new product to Firebase
    async addProduct(productData) {
        if (!this.init()) return null;

        try {
            const productsRef = window.collection(window.db, 'products');
            const productRef = await window.addDoc(productsRef, {
                ...productData,
                createdAt: window.serverTimestamp(),
                updatedAt: window.serverTimestamp()
            });

            return {
                id: productRef.id,
                ...productData
            };
        } catch (error) {
            console.error('Error adding product:', error);
            throw error;
        }
    },

    // Update an existing product
    async updateProduct(productId, updateData) {
        if (!this.init()) return null;

        try {
            const productRef = window.doc(window.db, 'products', productId);
            await window.setDoc(productRef, {
                ...updateData,
                updatedAt: window.serverTimestamp()
            }, { merge: true });

            return true;
        } catch (error) {
            console.error('Error updating product:', error);
            throw error;
        }
    },

    // Delete a product
    async deleteProduct(productId) {
        if (!this.init()) return false;

        try {
            const productRef = window.doc(window.db, 'products', productId);
            await window.deleteDoc(productRef);
            console.log(`Product ${productId} deleted successfully`);
            return true;
        } catch (error) {
            console.error('Error deleting product:', error);
            throw error;
        }
    },

    // Get all products with optional filtering
    async getAllProducts(limit = 50, category = null, searchQuery = null) {
        if (!this.init()) return [];

        try {
            let query = window.collection(window.db, 'products');
            
            // Apply category filter if specified
            if (category && category !== 'all') {
                query = window.query(query, window.where('category', '==', category));
            }

            const snapshot = await window.getDocs(query);
            let products = [];

            snapshot.forEach(doc => {
                products.push({
                    id: doc.id,
                    ...doc.data()
                });
            });

            // Apply search filter if specified
            if (searchQuery) {
                const queryLower = searchQuery.toLowerCase();
                products = products.filter(product => 
                    product.title.toLowerCase().includes(queryLower) ||
                    product.description.toLowerCase().includes(queryLower) ||
                    (product.tags && product.tags.some(tag => tag.toLowerCase().includes(queryLower)))
                );
            }

            // Apply limit
            if (limit && products.length > limit) {
                products = products.slice(0, limit);
            }

            return products;
        } catch (error) {
            console.error('Error getting products:', error);
            throw error;
        }
    },

    // Get a single product by ID
    async getProductById(productId) {
        if (!this.init()) return null;

        try {
            const productDoc = await window.getDoc(window.doc(window.db, 'products', productId));
            
            if (productDoc.exists()) {
                return {
                    id: productDoc.id,
                    ...productDoc.data()
                };
            }
            
            return null;
        } catch (error) {
            console.error('Error getting product:', error);
            throw error;
        }
    },

    // Get a product by handle (slug)
    async getProductByHandle(handle) {
        if (!this.init()) return null;

        try {
            const query = window.query(
                window.collection(window.db, 'products'),
                window.where('handle', '==', handle)
            );
            
            const snapshot = await window.getDocs(query);
            
            if (!snapshot.empty) {
                const doc = snapshot.docs[0];
                return {
                    id: doc.id,
                    ...doc.data()
                };
            }
            
            return null;
        } catch (error) {
            console.error('Error getting product by handle:', error);
            throw error;
        }
    },

    // Search products
    async searchProducts(query, limit = 20) {
        if (!this.init()) return [];

        try {
            const allProducts = await this.getAllProducts(100); // Get more products for search
            
            const queryLower = query.toLowerCase();
            const results = allProducts.filter(product => 
                product.title.toLowerCase().includes(queryLower) ||
                product.description.toLowerCase().includes(queryLower) ||
                (product.tags && product.tags.some(tag => tag.toLowerCase().includes(queryLower)))
            );

            return results.slice(0, limit);
        } catch (error) {
            console.error('Error searching products:', error);
            throw error;
        }
    },

    // Get products by category
    async getProductsByCategory(category, limit = 20) {
        if (!this.init()) return [];

        try {
            const query = window.query(
                window.collection(window.db, 'products'),
                window.where('category', '==', category)
            );
            
            const snapshot = await window.getDocs(query);
            let products = [];

            snapshot.forEach(doc => {
                products.push({
                    id: doc.id,
                    ...doc.data()
                });
            });

            if (limit && products.length > limit) {
                products = products.slice(0, limit);
            }

            return products;
        } catch (error) {
            console.error('Error getting products by category:', error);
            throw error;
        }
    },

    // Get featured products
    async getFeaturedProducts(limit = 6) {
        if (!this.init()) return [];

        try {
            const query = window.query(
                window.collection(window.db, 'products'),
                window.where('featured', '==', true)
            );
            
            const snapshot = await window.getDocs(query);
            let products = [];

            snapshot.forEach(doc => {
                products.push({
                    id: doc.id,
                    ...doc.data()
                });
            });

            if (limit && products.length > limit) {
                products = products.slice(0, limit);
            }

            return products;
        } catch (error) {
            console.error('Error getting featured products:', error);
            throw error;
        }
    },

    // Get product categories
    async getProductCategories() {
        if (!this.init()) return [];

        try {
            const snapshot = await window.getDocs(window.collection(window.db, 'products'));
            const categories = new Set();
            
            snapshot.forEach(doc => {
                const data = doc.data();
                if (data.category) {
                    categories.add(data.category);
                }
            });

            return Array.from(categories);
        } catch (error) {
            console.error('Error getting categories:', error);
            throw error;
        }
    },

    // Transform product data to match expected format (for compatibility)
    transformProduct(firebaseProduct) {
        if (!firebaseProduct) return null;

        return {
            id: firebaseProduct.id,
            title: firebaseProduct.title || '',
            handle: firebaseProduct.handle || '',
            description: firebaseProduct.description || '',
            descriptionHtml: firebaseProduct.descriptionHtml || firebaseProduct.description || '',
            productType: firebaseProduct.productType || firebaseProduct.category || '',
            tags: firebaseProduct.tags || [],
            vendor: firebaseProduct.vendor || 'DH Electronics',
            images: firebaseProduct.images || [],
            variants: firebaseProduct.variants || [],
            price: firebaseProduct.price || '0.00',
            compareAtPrice: firebaseProduct.compareAtPrice || null,
            available: firebaseProduct.available !== false,
            category: firebaseProduct.category || '',
            featured: firebaseProduct.featured || false,
            specifications: firebaseProduct.specifications || [],
            features: firebaseProduct.features || []
        };
    },

    // Format price with currency
    formatPrice(amount, currencyCode = 'DZD') {
        if (!amount) return '';
        
        const price = parseFloat(amount);
        
        // For DZD, format without currency symbol but with proper formatting
        if (currencyCode === 'DZD') {
            return new Intl.NumberFormat('ar-DZ', {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
            }).format(price) + ' DZD';
        }
        
        // For other currencies, use standard formatting
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currencyCode
        }).format(price);
    },

    // Clear all products (use with caution!)
    async clearAllProducts() {
        if (!this.init()) return false;

        try {
            const snapshot = await window.getDocs(window.collection(window.db, 'products'));
            const deletePromises = snapshot.docs.map(doc => window.deleteDoc(doc.ref));
            await Promise.all(deletePromises);
            return true;
        } catch (error) {
            console.error('Error clearing products:', error);
            throw error;
        }
    }
};

       // Initialize when DOM is ready
       if (typeof window !== 'undefined') {
           if (document.readyState === 'loading') {
               document.addEventListener('DOMContentLoaded', () => {
                   // Initialize Firebase products service
                   if (window.firebaseProducts) {
                       window.firebaseProducts.init();
                   }
               });
           } else {
               // DOM already loaded
               if (window.firebaseProducts) {
                   window.firebaseProducts.init();
               }
           }
       }

       // Firebase configuration (updated)
       const firebaseConfig = {
           apiKey: "AIzaSyAKB4phQCo436MX5wTX_HEoMbh1Y6JkrJY",
           authDomain: "testing-filed.firebaseapp.com",
           projectId: "testing-filed",
           storageBucket: "testing-filed.firebasestorage.app",
           messagingSenderId: "241462417456",
           appId: "1:241462417456:web:6089931c1c75131c4535f5",
           measurementId: "G-H27L480MKE"
       };
