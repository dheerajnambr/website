// ===== ADVANCED LIBRARY ICON ANIMATION CONTROLLER =====

document.addEventListener('DOMContentLoaded', function() {
    const libraryIcon = document.getElementById('libraryIcon');
    let currentAnimation = 0;
    let animationInterval;
    
    if (libraryIcon) {
        // Available animations
        const animations = [
            'rainbow', 'morph', 'pulse', 'bounce', 'spin', 
            'shake', 'wiggle', 'zoom', 'flip', 'slide', 
            'elastic', 'rotate3d', 'glitch'
        ];
        
        // Initialize with default animation
        startAnimationCycle();
        
        // Click event for manual animation change
        libraryIcon.addEventListener('click', function() {
            // Remove all animation classes
            removeAllAnimations();
            
            // Add shake animation for click feedback
            libraryIcon.classList.add('shake');
            
            // Remove shake after animation completes
            setTimeout(() => {
                libraryIcon.classList.remove('shake');
                startAnimationCycle();
            }, 500);
        });
        
        // Hover effects
        libraryIcon.addEventListener('mouseenter', function() {
            pauseAnimations();
        });
        
        libraryIcon.addEventListener('mouseleave', function() {
            resumeAnimations();
        });
        
        // Double click for special effect
        libraryIcon.addEventListener('dblclick', function() {
            specialEffect();
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', function(e) {
            if (e.ctrlKey && e.shiftKey) {
                switch(e.key) {
                    case '1':
                        setAnimation('rainbow');
                        break;
                    case '2':
                        setAnimation('morph');
                        break;
                    case '3':
                        setAnimation('pulse');
                        break;
                    case '4':
                        setAnimation('bounce');
                        break;
                    case '5':
                        setAnimation('spin');
                        break;
                    case '6':
                        setAnimation('glitch');
                        break;
                }
            }
        });
    }
    
    // Function to start animation cycle
    function startAnimationCycle() {
        if (animationInterval) {
            clearInterval(animationInterval);
        }
        
        animationInterval = setInterval(() => {
            const randomAnimation = animations[Math.floor(Math.random() * animations.length)];
            setAnimation(randomAnimation);
        }, 8000); // Change animation every 8 seconds
    }
    
    // Function to set specific animation
    function setAnimation(animationName) {
        removeAllAnimations();
        libraryIcon.classList.add(animationName);
        
        // Show notification
        showAnimationNotification(animationName);
    }
    
    // Function to remove all animations
    function removeAllAnimations() {
        const animationClasses = [
            'rainbow', 'morph', 'pulse', 'bounce', 'spin', 
            'shake', 'wiggle', 'zoom', 'flip', 'slide', 
            'elastic', 'rotate3d', 'glitch'
        ];
        
        animationClasses.forEach(className => {
            libraryIcon.classList.remove(className);
        });
    }
    
    // Function to pause animations
    function pauseAnimations() {
        libraryIcon.style.animationPlayState = 'paused';
    }
    
    // Function to resume animations
    function resumeAnimations() {
        libraryIcon.style.animationPlayState = 'running';
    }
    
    // Function for special effect
    function specialEffect() {
        removeAllAnimations();
        
        // Create particle effect
        createParticleEffect();
        
        // Add multiple animations in sequence
        setTimeout(() => libraryIcon.classList.add('spin'), 0);
        setTimeout(() => {
            libraryIcon.classList.remove('spin');
            libraryIcon.classList.add('morph');
        }, 1000);
        setTimeout(() => {
            libraryIcon.classList.remove('morph');
            libraryIcon.classList.add('rainbow');
        }, 2000);
        setTimeout(() => {
            libraryIcon.classList.remove('rainbow');
            startAnimationCycle();
        }, 4000);
    }
    
    // Function to create particle effect
    function createParticleEffect() {
        for (let i = 0; i < 10; i++) {
            const particle = document.createElement('div');
            particle.style.position = 'absolute';
            particle.style.width = '4px';
            particle.style.height = '4px';
            particle.style.background = `hsl(${Math.random() * 360}, 70%, 60%)`;
            particle.style.borderRadius = '50%';
            particle.style.pointerEvents = 'none';
            particle.style.zIndex = '1000';
            
            const rect = libraryIcon.getBoundingClientRect();
            particle.style.left = rect.left + rect.width / 2 + 'px';
            particle.style.top = rect.top + rect.height / 2 + 'px';
            
            document.body.appendChild(particle);
            
            // Animate particle
            particle.animate([
                { 
                    transform: 'translate(0, 0) scale(1)',
                    opacity: 1
                },
                { 
                    transform: `translate(${(Math.random() - 0.5) * 200}px, ${(Math.random() - 0.5) * 200}px) scale(0)`,
                    opacity: 0
                }
            ], {
                duration: 1000,
                easing: 'ease-out'
            }).onfinish = () => {
                particle.remove();
            };
        }
    }
    
    // Function to show animation notification
    function showAnimationNotification(animationName) {
        const notification = document.createElement('div');
        notification.textContent = `Animation: ${animationName}`;
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.background = 'rgba(102, 126, 234, 0.9)';
        notification.style.color = 'white';
        notification.style.padding = '10px 15px';
        notification.style.borderRadius = '5px';
        notification.style.fontSize = '12px';
        notification.style.zIndex = '10000';
        notification.style.opacity = '0';
        notification.style.transition = 'opacity 0.3s ease';
        
        document.body.appendChild(notification);
        
        // Fade in
        setTimeout(() => {
            notification.style.opacity = '1';
        }, 100);
        
        // Fade out and remove
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 2000);
    }
});


// Global variables
let currentBookId = null;
let currentPdfId = null;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    setupSearch();
    setupFilters();
    setupModals();
    setupAnimations();
    setupTooltips();
    setupLazyLoading();
});

// Initialize application
function initializeApp() {
    // Add loading states
    addLoadingStates();
    
    // Initialize auto-hide flash messages
    setupFlashMessages();
    
    // Setup scroll animations
    setupScrollAnimations();
}

// Setup event listeners
function setupEventListeners() {
    // Book actions
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('edit-book')) {
            handleEditBook(e.target.dataset.bookId);
        }
        if (e.target.classList.contains('delete-book')) {
            handleDeleteBook(e.target.dataset.bookId);
        }
        if (e.target.classList.contains('read-pdf')) {
            handleReadPdf(e.target.dataset.pdfId);
        }
        if (e.target.classList.contains('edit-pdf')) {
            handleEditPdf(e.target.dataset.pdfId);
        }
        if (e.target.classList.contains('delete-pdf')) {
            handleDeletePdf(e.target.dataset.pdfId);
        }
        if (e.target.classList.contains('action-btn')) {
            e.preventDefault();
            const action = e.target.closest('.action-btn').classList.contains('edit') ? 'edit' : 
                          e.target.closest('.action-btn').classList.contains('delete') ? 'delete' : 'read';
            const id = e.target.closest('.action-btn').dataset.bookId || e.target.closest('.action-btn').dataset.pdfId;
            
            if (action === 'edit' && id) {
                if (e.target.closest('.action-btn').dataset.bookId) {
                    handleEditBook(id);
                } else if (e.target.closest('.action-btn').dataset.pdfId) {
                    handleEditPdf(id);
                }
            } else if (action === 'delete' && id) {
                if (e.target.closest('.action-btn').dataset.bookId) {
                    handleDeleteBook(id);
                } else if (e.target.closest('.action-btn').dataset.pdfId) {
                    handleDeletePdf(id);
                }
            } else if (action === 'read' && id) {
                handleReadPdf(id);
            }
        }
    });
    
    // Form submissions
    document.addEventListener('submit', function(e) {
        if (e.target.id === 'add-book-form') {
            handleAddBook(e);
        }
        if (e.target.id === 'edit-book-form') {
            handleEditBookSubmit(e);
        }
        if (e.target.id === 'add-pdf-form') {
            handleAddPdf(e);
        }
        if (e.target.id === 'edit-pdf-form') {
            handleEditPdfSubmit(e);
        }
        if (e.target.id === 'comment-form') {
            handleCommentSubmit(e);
        }
        if (e.target.id === 'login-form') {
            handleLogin(e);
        }
    });
    
    // File uploads
    document.addEventListener('change', function(e) {
        if (e.target.type === 'file') {
            handleFileUpload(e.target);
        }
    });
    
    // Modal close buttons
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('close') || e.target.classList.contains('modal-close')) {
            const modal = e.target.closest('.modal');
            if (modal) {
                closeModal(modal);
            }
        }
    });
}

// Search functionality
function setupSearch() {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                performSearch(this.value);
            }, 300);
        });
    }
}

function performSearch(query) {
    const bookCards = document.querySelectorAll('.book-card, .pdf-card');
    const queryLower = query.toLowerCase();
    
    bookCards.forEach(card => {
        const title = card.querySelector('.book-title, .pdf-title')?.textContent.toLowerCase() || '';
        const author = card.querySelector('.book-author, .pdf-author')?.textContent.toLowerCase() || '';
        const genre = card.querySelector('.primary-genre, .sub-genre')?.textContent.toLowerCase() || '';
        
        if (title.includes(queryLower) || author.includes(queryLower) || genre.includes(queryLower)) {
            card.style.display = 'block';
            card.classList.add('search-highlight');
            // Add pulse animation for search results
            card.classList.add('pulse');
            setTimeout(() => card.classList.remove('pulse'), 1000);
        } else {
            card.style.display = 'none';
            card.classList.remove('search-highlight');
        }
    });
    
    // Update results count
    updateResultsCount();
}

// Filters functionality
function setupFilters() {
    const filterSelects = document.querySelectorAll('.filter-select, .rack-filter, .genre-filter');
    filterSelects.forEach(select => {
        select.addEventListener('change', function() {
            applyFilters();
        });
    });
    
    // Clear filters button
    const clearFilterBtn = document.querySelector('.clear-filter');
    if (clearFilterBtn) {
        clearFilterBtn.addEventListener('click', function(e) {
            e.preventDefault();
            clearFilters();
        });
    }
}

function applyFilters() {
    const rackFilter = document.getElementById('rack-filter')?.value;
    const genreFilter = document.getElementById('genre-filter')?.value;
    
    const bookCards = document.querySelectorAll('.book-card, .pdf-card');
    
    bookCards.forEach(card => {
        let show = true;
        
        if (rackFilter && rackFilter !== 'all') {
            const cardRack = card.dataset.rack;
            if (cardRack !== rackFilter) show = false;
        }
        
        if (genreFilter && genreFilter !== 'all') {
            const cardGenre = card.dataset.genre;
            if (cardGenre !== genreFilter) show = false;
        }
        
        card.style.display = show ? 'block' : 'none';
        
        if (show) {
            // Add animation when showing cards
            card.style.animation = 'slideInUp 0.6s ease-out';
        }
    });
    
    updateResultsCount();
}

function clearFilters() {
    const filterSelects = document.querySelectorAll('.filter-select, .rack-filter, .genre-filter');
    filterSelects.forEach(select => {
        select.value = 'all';
    });
    
    const bookCards = document.querySelectorAll('.book-card, .pdf-card');
    bookCards.forEach(card => {
        card.style.display = 'block';
        card.classList.remove('search-highlight');
    });
    
    updateResultsCount();
}

function updateResultsCount() {
    const visibleCards = document.querySelectorAll('.book-card[style*="block"], .pdf-card[style*="block"], .book-card:not([style]), .pdf-card:not([style])').length;
    const totalCards = document.querySelectorAll('.book-card, .pdf-card').length;
    
    const countElement = document.getElementById('results-count');
    if (countElement) {
        countElement.textContent = `${visibleCards} of ${totalCards} books`;
    }
}

// Modal functionality
function setupModals() {
    // Close modals when clicking outside
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal')) {
            closeModal(e.target);
        }
    });
    
    // Close modals with escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const openModal = document.querySelector('.modal.show');
            if (openModal) {
                closeModal(openModal);
            }
        }
    });
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
        
        // Focus first input
        const firstInput = modal.querySelector('input, textarea, select');
        if (firstInput) {
            setTimeout(() => firstInput.focus(), 100);
        }
        
        // Add entrance animation
        modal.style.animation = 'fadeIn 0.3s ease-out';
    }
}

function closeModal(modal) {
    if (typeof modal === 'string') {
        modal = document.getElementById(modal);
    }
    if (modal) {
        modal.classList.remove('show');
        document.body.style.overflow = '';
        
        // Clear form data
        const form = modal.querySelector('form');
        if (form) {
            form.reset();
        }
        
        // Add exit animation
        modal.style.animation = 'fadeOut 0.3s ease-out';
    }
}

// Book management functions
function handleAddBook(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<div class="loading"></div> Adding...';
    submitBtn.disabled = true;
    
    // Simulate form submission (replace with actual AJAX call)
    setTimeout(() => {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        closeModal('add-book-modal');
        showNotification('Book added successfully!', 'success');
        // Reload page or update book list
        location.reload();
    }, 1500);
}

function handleEditBook(bookId) {
    currentBookId = bookId;
    
    // Fetch book data (replace with actual AJAX call)
    fetch(`/api/book/${bookId}`)
        .then(response => response.json())
        .then(data => {
            populateEditForm(data);
            openModal('edit-book-modal');
        })
        .catch(error => {
            showNotification('Error loading book data', 'error');
        });
}

function populateEditForm(book) {
    const form = document.getElementById('edit-book-form');
    if (form) {
        form.querySelector('input[name="title"]').value = book.title || '';
        form.querySelector('input[name="author"]').value = book.author || '';
        form.querySelector('input[name="personal_book_number"]').value = book.personal_book_number || '';
        // ... populate other fields
    }
}

function handleEditBookSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<div class="loading"></div> Updating...';
    submitBtn.disabled = true;
    
    // Simulate form submission
    setTimeout(() => {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        closeModal('edit-book-modal');
        showNotification('Book updated successfully!', 'success');
        location.reload();
    }, 1500);
}

function handleDeleteBook(bookId) {
    if (confirm('Are you sure you want to delete this book? This action cannot be undone.')) {
        // Show loading state
        showNotification('Deleting book...', 'info');
        
        // Simulate deletion
        setTimeout(() => {
            showNotification('Book deleted successfully!', 'success');
            location.reload();
        }, 1000);
    }
}

// PDF management functions
function handleAddPdf(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    // Validate file
    const fileInput = e.target.querySelector('input[type="file"]');
    if (!fileInput.files[0]) {
        showNotification('Please select a PDF file', 'error');
        return;
    }
    
    if (!fileInput.files[0].name.toLowerCase().endsWith('.pdf')) {
        showNotification('Please select a valid PDF file', 'error');
        return;
    }
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<div class="loading"></div> Uploading...';
    submitBtn.disabled = true;
    
    // Simulate upload
    setTimeout(() => {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        closeModal('add-pdf-modal');
        showNotification('PDF book uploaded successfully!', 'success');
        location.reload();
    }, 2000);
}

function handleReadPdf(pdfId) {
    // Open PDF reader in new tab/window
    window.open(`/pdf-reader/${pdfId}`, '_blank');
}

function handleEditPdf(pdfId) {
    currentPdfId = pdfId;
    
    // Fetch PDF data
    fetch(`/api/pdf/${pdfId}`)
        .then(response => response.json())
        .then(data => {
            populateEditPdfForm(data);
            openModal('edit-pdf-modal');
        })
        .catch(error => {
            showNotification('Error loading PDF data', 'error');
        });
}

function populateEditPdfForm(pdf) {
    const form = document.getElementById('edit-pdf-form');
    if (form) {
        form.querySelector('input[name="title"]').value = pdf.title || '';
        form.querySelector('input[name="author"]').value = pdf.author || '';
        // ... populate other fields
    }
}

function handleEditPdfSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<div class="loading"></div> Updating...';
    submitBtn.disabled = true;
    
    // Simulate form submission
    setTimeout(() => {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        closeModal('edit-pdf-modal');
        showNotification('PDF book updated successfully!', 'success');
        location.reload();
    }, 1500);
}

function handleDeletePdf(pdfId) {
    if (confirm('Are you sure you want to delete this PDF book? This action cannot be undone.')) {
        showNotification('Deleting PDF book...', 'info');
        
        setTimeout(() => {
            showNotification('PDF book deleted successfully!', 'success');
            location.reload();
        }, 1000);
    }
}

// Comments functionality
function handleCommentSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<div class="loading"></div> Posting...';
    submitBtn.disabled = true;
    
    // Simulate comment submission
    setTimeout(() => {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        e.target.reset();
        showNotification('Comment posted successfully!', 'success');
        // Reload comments section
        location.reload();
    }, 1000);
}

// Authentication
function handleLogin(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<div class="loading"></div> Logging in...';
    submitBtn.disabled = true;
    
    // Simulate login
    setTimeout(() => {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        showNotification('Login successful!', 'success');
        location.reload();
    }, 1500);
}

// File upload handling
function handleFileUpload(input) {
    const file = input.files[0];
    if (!file) return;
    
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
        showNotification('Invalid file type. Please select an image or PDF file.', 'error');
        input.value = '';
        return;
    }
    
    // Validate file size (5MB limit)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
        showNotification('File size too large. Please select a file smaller than 5MB.', 'error');
        input.value = '';
        return;
    }
    
    // Show preview for images
    if (file.type.startsWith('image/')) {
        showImagePreview(input, file);
    }
    
    // Add success animation to input
    input.parentElement.classList.add('success-checkmark');
    setTimeout(() => {
        input.parentElement.classList.remove('success-checkmark');
    }, 2000);
}

function showImagePreview(input, file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        let preview = input.parentNode.querySelector('.image-preview');
        if (!preview) {
            preview = document.createElement('div');
            preview.className = 'image-preview';
            preview.style.cssText = `
                margin-top: 10px;
                width: 100px;
                height: 100px;
                border-radius: 8px;
                overflow: hidden;
                border: 2px solid var(--border-color);
            `;
            input.parentNode.appendChild(preview);
        }
        
        preview.innerHTML = `<img src="${e.target.result}" style="width: 100%; height: 100%; object-fit: cover;">`;
    };
    reader.readAsDataURL(file);
}

// Notifications
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${getNotificationIcon(type)}"></i>
        <span>${message}</span>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--${type === 'error' ? 'danger' : type}-gradient);
        color: white;
        padding: 15px 20px;
        border-radius: var(--border-radius);
        box-shadow: var(--shadow-medium);
        z-index: 3000;
        display: flex;
        align-items: center;
        gap: 10px;
        animation: slideInRight 0.3s ease-out;
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

function getNotificationIcon(type) {
    const icons = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    return icons[type] || 'info-circle';
}

// Flash messages
function setupFlashMessages() {
    const flashMessages = document.querySelectorAll('.flash-message');
    flashMessages.forEach(message => {
        setTimeout(() => {
            message.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => {
                if (message.parentNode) {
                    message.parentNode.removeChild(message);
                }
            }, 300);
        }, 5000);
    });
}

// Loading states
function addLoadingStates() {
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(btn => {
        if (btn.type === 'submit') {
            btn.addEventListener('click', function() {
                if (!this.disabled) {
                    this.innerHTML = '<div class="loading"></div> Loading...';
                    this.disabled = true;
                }
            });
        }
    });
}

// Tooltips
function setupTooltips() {
    const tooltipElements = document.querySelectorAll('[data-tooltip]');
    tooltipElements.forEach(element => {
        element.addEventListener('mouseenter', showTooltip);
        element.addEventListener('mouseleave', hideTooltip);
    });
}

function showTooltip(e) {
    const tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.textContent = e.target.dataset.tooltip;
    tooltip.style.cssText = `
        position: absolute;
        background: var(--dark-color);
        color: white;
        padding: 5px 10px;
        border-radius: 4px;
        font-size: 0.8rem;
        z-index: 1000;
        pointer-events: none;
    `;
    
    document.body.appendChild(tooltip);
    
    const rect = e.target.getBoundingClientRect();
    tooltip.style.left = rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2) + 'px';
    tooltip.style.top = rect.top - tooltip.offsetHeight - 5 + 'px';
}

function hideTooltip() {
    const tooltip = document.querySelector('.tooltip');
    if (tooltip) {
        tooltip.remove();
    }
}

// Lazy loading
function setupLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.classList.remove('lazy');
                img.classList.add('loaded');
                imageObserver.unobserve(img);
            }
        });
    });
    
    images.forEach(img => imageObserver.observe(img));
}

// Scroll animations
function setupScrollAnimations() {
    const animatedElements = document.querySelectorAll('.book-card, .pdf-card, .card');
    
    const animationObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.animation = 'slideInUp 0.6s ease-out';
                entry.target.style.animationFillMode = 'forwards';
            }
        });
    });
    
    animatedElements.forEach(el => animationObserver.observe(el));
}

// Animations
function setupAnimations() {
    // Add hover effects to cards
    const cards = document.querySelectorAll('.book-card, .pdf-card, .card');
    cards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-15px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
        });
    });
    
    // Add pulse animation to buttons on click
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', function() {
            this.classList.add('pulse');
            setTimeout(() => this.classList.remove('pulse'), 600);
        });
    });
}

// Utility functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
    
    @keyframes fadeInUp {
        from { transform: translateY(30px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
    }
    
    @keyframes fadeOut {
        from { opacity: 1; }
        to { opacity: 0; }
    }
    
    .search-highlight {
        animation: pulse 0.5s ease-in-out;
    }
    
    .lazy {
        opacity: 0;
        transition: opacity 0.3s;
    }
    
    .lazy.loaded {
        opacity: 1;
    }
    
    .notification {
        backdrop-filter: blur(10px);
        border: 1px solid rgba(255, 255, 255, 0.2);
    }
`;
document.head.appendChild(style);