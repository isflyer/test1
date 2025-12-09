// Library data structure
let libraryData = {
    shelves: ['to-read', 'read', 'favourite', 'hated', 'other'],
    items: [],
    libraryName: '📚 My Personal Library',
    libraryId: null,
    sharedLibraryId: null,
    aisleSettings: {
        text: 'AISLE',
        color1: '#8B7355',
        color2: '#6B5B4A'
    },
    librarySettings: {
        bgColor1: '#667eea',
        bgColor2: '#764ba2',
        shelfBg: 'rgba(255, 255, 255, 0.95)',
        shelfBorder: 'rgba(204, 204, 204, 0.3)'
    },
    apiKeys: {
        omdb: '',
        rawg: '',
        igdb: '',
        customUrl: ''
    }
};

// Collaborative sync
let syncInterval = null;
let isSyncing = false;

// Reading session tracking
let readingSessions = {};
let currentReadingSession = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    loadLibraryData();
    initializeShelves();
    initializeModals();
    loadAisleSettings();
    loadLibrarySettings();
    loadApiKeys();
    setupLibraryTitle();
    setupSharing();
    setupReview();
    initializeLibraryId();
    renderShelves();
    renderItems();
    setupDragAndDrop();
    setupReadingTracker();
    setupGameTracker();
    startSync();
});

// Load data from localStorage
function loadLibraryData() {
    const saved = localStorage.getItem('libraryData');
    if (saved) {
        const parsed = JSON.parse(saved);
        libraryData = { ...libraryData, ...parsed };
        if (!libraryData.aisleSettings) {
            libraryData.aisleSettings = {
                text: 'AISLE',
                color1: '#8B7355',
                color2: '#6B5B4A'
            };
        }
        if (!libraryData.apiKeys) {
            libraryData.apiKeys = {
                omdb: '',
                rawg: '',
                igdb: '',
                customUrl: ''
            };
        }
        if (!libraryData.libraryName) {
            libraryData.libraryName = '📚 My Personal Library';
        }
        if (!libraryData.librarySettings) {
            libraryData.librarySettings = {
                bgColor1: '#667eea',
                bgColor2: '#764ba2',
                shelfBg: 'rgba(255, 255, 255, 0.95)',
                shelfBorder: 'rgba(204, 204, 204, 0.3)'
            };
        }
    }
    const savedSessions = localStorage.getItem('readingSessions');
    if (savedSessions) {
        readingSessions = JSON.parse(savedSessions);
    }
}

// Load API keys
function loadApiKeys() {
    const saved = localStorage.getItem('apiKeys');
    if (saved) {
        libraryData.apiKeys = { ...libraryData.apiKeys, ...JSON.parse(saved) };
    }
}

// Load library settings
function loadLibrarySettings() {
    if (libraryData.librarySettings) {
        document.documentElement.style.setProperty('--library-bg', 
            `linear-gradient(135deg, ${libraryData.librarySettings.bgColor1} 0%, ${libraryData.librarySettings.bgColor2} 100%)`);
        document.documentElement.style.setProperty('--shelf-bg', libraryData.librarySettings.shelfBg);
        document.documentElement.style.setProperty('--shelf-border', libraryData.librarySettings.shelfBorder);
    }
    if (libraryData.libraryName) {
        document.getElementById('libraryTitle').textContent = libraryData.libraryName;
    }
}

// Setup library title editing
function setupLibraryTitle() {
    const titleEl = document.getElementById('libraryTitle');
    titleEl.addEventListener('dblclick', () => {
        const currentText = titleEl.textContent;
        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentText;
        input.maxLength = 32;
        input.className = 'editable-title';
        input.style.cssText = 'background: white; border: 2px solid #667eea; border-radius: 5px; padding: 5px 10px; font-size: 2.5em; font-weight: 700; color: #333; width: 100%; max-width: 600px;';
        
        titleEl.replaceWith(input);
        input.focus();
        input.select();
        
        const finishEdit = () => {
            const newText = input.value.trim() || '📚 My Personal Library';
            libraryData.libraryName = newText;
            saveLibraryData();
            titleEl.textContent = newText;
            input.replaceWith(titleEl);
        };
        
        input.addEventListener('blur', finishEdit);
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                finishEdit();
            }
        });
    });
}

// Load aisle settings
function loadAisleSettings() {
    const library = document.querySelector('.library');
    if (libraryData.aisleSettings) {
        library.dataset.aisleText = libraryData.aisleSettings.text;
        document.documentElement.style.setProperty('--aisle-color', 
            `linear-gradient(135deg, ${libraryData.aisleSettings.color1} 0%, ${libraryData.aisleSettings.color2} 100%)`);
    }
}

// Save data to localStorage
function saveLibraryData() {
    // Update lastModified for all items
    libraryData.items.forEach(item => {
        if (!item.review) item.review = '';
        item.lastModified = Date.now();
    });
    
    localStorage.setItem('libraryData', JSON.stringify(libraryData));
    localStorage.setItem('readingSessions', JSON.stringify(readingSessions));
    
    // If in collaborative mode, sync to shared storage
    if (libraryData.sharedLibraryId) {
        const syncKey = `shared_library_${libraryData.sharedLibraryId}`;
        localStorage.setItem(syncKey, JSON.stringify(libraryData));
    }
}

// Initialize shelves
function initializeShelves() {
    updateShelfSelect();
}

// Render all shelves with continuous scrolling
function renderShelves() {
    const library = document.querySelector('.library');
    library.innerHTML = '';
    
    // Group shelves in pairs (left and right of aisle)
    const shelfPairs = [];
    for (let i = 0; i < libraryData.shelves.length; i += 2) {
        shelfPairs.push(libraryData.shelves.slice(i, i + 2));
    }
    
    // Calculate total rows needed
    const totalRows = Math.ceil(libraryData.shelves.length / 2);
    
    // Create aisle element
    const aisle = document.createElement('div');
    aisle.className = 'aisle-element';
    aisle.textContent = libraryData.aisleSettings.text || 'AISLE';
    aisle.style.gridColumn = '2';
    aisle.style.gridRow = `1 / ${totalRows + 1}`;
    library.appendChild(aisle);
    
    shelfPairs.forEach((pair, pairIndex) => {
        const row = pairIndex + 1;
        
        // Left shelf
        if (pair[0]) {
            const leftShelf = createShelfElement(pair[0]);
            leftShelf.style.gridColumn = '1';
            leftShelf.style.gridRow = row;
            library.appendChild(leftShelf);
        }
        
        // Right shelf
        if (pair[1]) {
            const rightShelf = createShelfElement(pair[1]);
            rightShelf.style.gridColumn = '3';
            rightShelf.style.gridRow = row;
            library.appendChild(rightShelf);
        }
    });
    
    // Ensure aisle spans all rows by setting explicit grid rows
    library.style.gridTemplateRows = `repeat(${totalRows}, auto)`;
    
    renderItems();
    setupDragAndDrop();
}

// Create shelf element
function createShelfElement(shelfName) {
    const shelf = document.createElement('div');
    shelf.className = 'shelf';
    shelf.dataset.shelf = shelfName;
    
    shelf.innerHTML = `
        <div class="shelf-label">${shelfName.charAt(0).toUpperCase() + shelfName.slice(1).replace('-', ' ')}</div>
        <div class="shelf-structure">
            <div class="shelf-top"></div>
            <div class="shelf-bottom"></div>
            <div class="shelf-left"></div>
            <div class="shelf-right"></div>
            <div class="books-container" data-shelf="${shelfName}"></div>
        </div>
    `;
    
    return shelf;
}

// Removed navigation - using continuous scrolling instead

// Initialize modals
function initializeModals() {
    const itemModal = document.getElementById('itemModal');
    const shelfModal = document.getElementById('shelfModal');
    const itemDetailsModal = document.getElementById('itemDetailsModal');
    const addItemBtn = document.getElementById('addItemBtn');
    const addShelfBtn = document.getElementById('addShelfBtn');
    const itemForm = document.getElementById('itemForm');
    const shelfForm = document.getElementById('shelfForm');

    // Open modals
    addItemBtn.addEventListener('click', () => {
        itemModal.style.display = 'block';
        updateShelfSelect();
    });

    addShelfBtn.addEventListener('click', () => {
        shelfModal.style.display = 'block';
    });

    const infoBtn = document.getElementById('infoBtn');
    const infoModal = document.getElementById('infoModal');
    
    infoBtn.addEventListener('click', () => {
        infoModal.style.display = 'block';
    });
    
    const findRecordBtn = document.getElementById('findRecordBtn');
    const findRecordModal = document.getElementById('findRecordModal');
    const findRecordForm = document.getElementById('findRecordForm');
    const searchQuery = document.getElementById('searchQuery');
    const searchResults = document.getElementById('searchResults');
    
    findRecordBtn.addEventListener('click', () => {
        findRecordModal.style.display = 'block';
        searchQuery.value = '';
        searchResults.innerHTML = '';
        searchQuery.focus();
    });
    
    searchQuery.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        searchResults.innerHTML = '';
        
        if (query.length < 1) return;
        
        const matches = libraryData.items.filter(item => 
            item.title.toLowerCase().includes(query)
        );
        
        if (matches.length === 0) {
            searchResults.innerHTML = '<p style="color: #666; padding: 20px; text-align: center;">No items found</p>';
            return;
        }
        
        matches.forEach(item => {
            const resultItem = document.createElement('div');
            resultItem.className = 'search-result-item';
            resultItem.style.cssText = 'padding: 12px; margin: 5px 0; background: #f5f5f5; border-radius: 8px; cursor: pointer; transition: background 0.2s;';
            resultItem.innerHTML = `
                <div style="font-weight: 600; color: #333;">${item.title}</div>
                <div style="font-size: 12px; color: #666; margin-top: 4px;">Type: ${item.type} | Shelf: ${item.shelf}</div>
            `;
            resultItem.addEventListener('click', () => {
                findRecordModal.style.display = 'none';
                showItemDetails(item);
            });
            resultItem.addEventListener('mouseenter', () => {
                resultItem.style.background = '#e0e0e0';
            });
            resultItem.addEventListener('mouseleave', () => {
                resultItem.style.background = '#f5f5f5';
            });
            searchResults.appendChild(resultItem);
        });
    });
    
    const customizeLibraryBtn = document.getElementById('customizeLibraryBtn');
    const libraryCustomizeModal = document.getElementById('libraryCustomizeModal');
    const libraryCustomizeForm = document.getElementById('libraryCustomizeForm');

    customizeLibraryBtn.addEventListener('click', () => {
        document.getElementById('libraryBackground').value = libraryData.librarySettings.bgColor1;
        document.getElementById('libraryBackground2').value = libraryData.librarySettings.bgColor2;
        document.getElementById('shelfBgColor').value = libraryData.librarySettings.shelfBg === 'rgba(255, 255, 255, 0.95)' ? '#ffffff' : libraryData.librarySettings.shelfBg;
        document.getElementById('shelfBorderColor').value = libraryData.librarySettings.shelfBorder === 'rgba(204, 204, 204, 0.3)' ? '#cccccc' : libraryData.librarySettings.shelfBorder;
        document.getElementById('aisleText').value = libraryData.aisleSettings.text || 'AISLE';
        document.getElementById('aisleColor1').value = libraryData.aisleSettings.color1;
        document.getElementById('aisleColor2').value = libraryData.aisleSettings.color2;
        libraryCustomizeModal.style.display = 'block';
    });

    libraryCustomizeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        libraryData.librarySettings = {
            bgColor1: document.getElementById('libraryBackground').value,
            bgColor2: document.getElementById('libraryBackground2').value,
            shelfBg: document.getElementById('shelfBgColor').value,
            shelfBorder: document.getElementById('shelfBorderColor').value
        };
        libraryData.aisleSettings = {
            text: document.getElementById('aisleText').value || 'AISLE',
            color1: document.getElementById('aisleColor1').value,
            color2: document.getElementById('aisleColor2').value
        };
        saveLibraryData();
        loadLibrarySettings();
        loadAisleSettings();
        libraryCustomizeModal.style.display = 'none';
    });

    // Close modals
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            modal.style.display = 'none';
        });
    });

    // Close on outside click
    window.addEventListener('click', (e) => {
        if (e.target === itemModal) {
            itemModal.style.display = 'none';
        }
        if (e.target === shelfModal) {
            shelfModal.style.display = 'none';
        }
        if (e.target === itemDetailsModal) {
            itemDetailsModal.style.display = 'none';
        }
        const coverModal = document.getElementById('coverSelectionModal');
        if (e.target === coverModal) {
            coverModal.style.display = 'none';
        }
        const findRecordModal = document.getElementById('findRecordModal');
        if (e.target === findRecordModal) {
            findRecordModal.style.display = 'none';
        }
        const libraryCustomizeModal = document.getElementById('libraryCustomizeModal');
        if (e.target === libraryCustomizeModal) {
            libraryCustomizeModal.style.display = 'none';
        }
        const infoModal = document.getElementById('infoModal');
        if (e.target === infoModal) {
            infoModal.style.display = 'none';
        }
    });

    // Handle form submissions
    itemForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('itemTitle').value;
        const type = document.getElementById('itemType').value;
        const shelf = document.getElementById('itemShelf').value;
        const color = document.getElementById('itemColor').value;
        const url = document.getElementById('itemUrl').value.trim();

        addItem(title, type, shelf, color, url);
        itemForm.reset();
        itemModal.style.display = 'none';
    });

    shelfForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const shelfName = document.getElementById('shelfName').value.trim();
        if (shelfName && !libraryData.shelves.includes(shelfName.toLowerCase())) {
            addShelf(shelfName);
            shelfForm.reset();
            shelfModal.style.display = 'none';
        } else {
            alert('Shelf name already exists or is invalid!');
        }
    });
}

// Update shelf select dropdown
function updateShelfSelect() {
    const shelfSelect = document.getElementById('itemShelf');
    shelfSelect.innerHTML = '';
    libraryData.shelves.forEach(shelf => {
        const option = document.createElement('option');
        option.value = shelf;
        option.textContent = shelf.charAt(0).toUpperCase() + shelf.slice(1).replace('-', ' ');
        shelfSelect.appendChild(option);
    });
}

// Add new item
function addItem(title, type, shelf, color, url = '') {
        const item = {
        id: Date.now().toString(),
        title: title,
        type: type,
        shelf: shelf,
        color: color,
        url: url || null,
        size: getRandomSize(),
        rating: 0,
        review: '',
        coverImage: null,
        statistics: null,
        totalPages: null,
        currentPage: 0,
        totalReadingTime: 0,
        totalGameTime: 0
    };
    
    libraryData.items.push(item);
    saveLibraryData();
    renderItems();
}

// Add new shelf
function addShelf(shelfName) {
    const normalizedName = shelfName.toLowerCase().replace(/\s+/g, '-');
    if (!libraryData.shelves.includes(normalizedName)) {
        libraryData.shelves.push(normalizedName);
        saveLibraryData();
        renderShelves();
        updateShelfSelect();
    }
}

// Get random size for book variation
function getRandomSize() {
    const sizes = ['small', 'medium', 'large'];
    return sizes[Math.floor(Math.random() * sizes.length)];
}

// Render all items
function renderItems() {
    // Clear all containers
    document.querySelectorAll('.books-container').forEach(container => {
        container.innerHTML = '';
    });

    // Render items to their shelves
    libraryData.items.forEach(item => {
        const container = document.querySelector(`.books-container[data-shelf="${item.shelf}"]`);
        if (container) {
            container.appendChild(createBookElement(item));
        }
    });

    // Re-setup drag and drop after rendering
    setupDragAndDrop();
}

// Create book element
function createBookElement(item) {
    const book = document.createElement('div');
    book.className = `book size-${item.size}`;
    book.draggable = true;
    book.dataset.itemId = item.id;
    book.dataset.type = item.type;
    book.style.setProperty('--book-color', item.color);

    const spine = document.createElement('div');
    spine.className = 'book-spine';
    
    // Don't show cover images on shelf view, only in menu
    // Cover images are only displayed in the details modal

    const title = document.createElement('div');
    title.className = 'book-title';
    title.textContent = item.title;

    const typeIndicator = document.createElement('div');
    typeIndicator.className = 'book-type';

    spine.appendChild(title);
    spine.appendChild(typeIndicator);
    book.appendChild(spine);

    // Double-click to view details
    let clickTimer = null;
    book.addEventListener('click', (e) => {
        if (e.target.closest('.book').classList.contains('dragging')) return;
        
        if (clickTimer === null) {
            clickTimer = setTimeout(() => {
                clickTimer = null;
            }, 300);
        } else {
            clearTimeout(clickTimer);
            clickTimer = null;
            showItemDetails(item);
        }
    });

    return book;
}

// Show item details
async function showItemDetails(item) {
    const modal = document.getElementById('itemDetailsModal');
    const titleEl = document.getElementById('itemDetailsTitle');
    const coverImg = document.getElementById('itemCoverImage');
    const loadingEl = document.getElementById('itemLoading');
    const statsEl = document.getElementById('itemStatistics');
    const ratingEl = document.getElementById('itemRating');
    const trackerEl = document.getElementById('readingTracker');
    const manualEntryBtn = document.getElementById('manualEntryBtn');
    
    titleEl.textContent = item.title;
    coverImg.style.display = 'none';
    coverImg.classList.remove('loaded');
    loadingEl.style.display = 'flex';
    statsEl.innerHTML = '';
    trackerEl.style.display = item.type === 'book' ? 'block' : 'none';
    
    // Set up manual entry button
    manualEntryBtn.onclick = () => {
        showManualEntryForm(item);
    };
    manualEntryBtn.dataset.itemId = item.id;
    
    // Set up change cover button
    const changeCoverBtn = document.getElementById('changeCoverBtn');
    changeCoverBtn.onclick = () => {
        document.getElementById('coverSelectionModal').style.display = 'block';
    };
    changeCoverBtn.style.display = item.coverImage ? 'block' : 'none';
    
    // Set up review
    setupReviewForItem(item);
    
    // Set up URL
    const urlSection = document.getElementById('itemUrlSection');
    const urlLink = document.getElementById('itemUrlLink');
    if (item.url) {
        urlLink.href = item.url;
        urlLink.textContent = '🔗 ' + (item.url.length > 50 ? item.url.substring(0, 50) + '...' : item.url);
        urlSection.style.display = 'block';
    } else {
        urlSection.style.display = 'none';
    }
    
    // Set rating
    updateStarRating(item.id, item.rating || 0);
    
    // Show/hide reading tracker button
    const trackerBtn = document.getElementById('readingTrackerBtn');
    const gameTrackerBtn = document.getElementById('gameTrackerBtn');
    if (item.type === 'book') {
        trackerBtn.style.display = 'block';
        trackerBtn.dataset.itemId = item.id;
        gameTrackerBtn.style.display = 'none';
    } else if (item.type === 'game') {
        trackerBtn.style.display = 'none';
        gameTrackerBtn.style.display = 'block';
        gameTrackerBtn.dataset.itemId = item.id;
    } else {
        trackerBtn.style.display = 'none';
        gameTrackerBtn.style.display = 'none';
    }
    
    // Initially show statistics, hide trackers
    document.getElementById('itemStatistics').style.display = 'block';
    document.getElementById('readingTracker').style.display = 'none';
    document.getElementById('gameTracker').style.display = 'none';
    
    modal.style.display = 'block';
    
    // Fetch item data
    try {
        const data = await fetchItemData(item);
        item.statistics = data.statistics;
        item.coverImage = data.coverImage || item.coverImage;
        
        // Update cover image
        if (data.coverImage) {
            coverImg.src = data.coverImage;
            coverImg.onload = () => {
                loadingEl.style.display = 'none';
                document.getElementById('coverNotFound').style.display = 'none';
                coverImg.style.display = 'block';
                coverImg.classList.add('loaded');
                document.getElementById('changeCoverBtn').style.display = 'block';
            };
            coverImg.onerror = () => {
                loadingEl.style.display = 'none';
                document.getElementById('coverNotFound').style.display = 'block';
                coverImg.style.display = 'none';
                document.getElementById('changeCoverBtn').style.display = 'none';
            };
        } else {
            loadingEl.style.display = 'none';
            document.getElementById('coverNotFound').style.display = 'block';
            document.getElementById('changeCoverBtn').style.display = 'none';
        }
        
        // Show change button if cover already exists
        if (item.coverImage) {
            document.getElementById('changeCoverBtn').style.display = 'block';
        }
        
        // Display statistics
        displayStatistics(item, data.statistics);
        
        // Update book element with cover
        if (data.coverImage) {
            renderItems();
        }
        
        saveLibraryData();
    } catch (error) {
        console.error('Error fetching item data:', error);
        loadingEl.textContent = 'Error loading data';
    }
}

// Fetch item data from APIs
async function fetchItemData(item) {
    const result = {
        coverImage: null,
        statistics: {}
    };
    
    try {
        if (item.type === 'book') {
            // Use Google Books API (no key required)
            // Try exact title first, then broader search
            let response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=intitle:"${encodeURIComponent(item.title)}"&maxResults=5`);
            let data = await response.json();
            
            // If no exact match, try broader search
            if (!data.items || data.items.length === 0) {
                response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(item.title)}&maxResults=5`);
                data = await response.json();
            }
            
            if (data.items && data.items.length > 0) {
                // Find best match (prefer exact title match)
                let book = data.items[0].volumeInfo;
                const searchTitle = item.title.toLowerCase();
                const exactMatch = data.items.find(bookItem => 
                    bookItem.volumeInfo.title.toLowerCase() === searchTitle
                );
                if (exactMatch) {
                    book = exactMatch.volumeInfo;
                }
                // Get larger cover image
                let coverUrl = book.imageLinks?.large || 
                              book.imageLinks?.medium ||
                              book.imageLinks?.thumbnail?.replace('zoom=1', 'zoom=0') ||
                              book.imageLinks?.smallThumbnail?.replace('zoom=1', 'zoom=0') || null;
                
                if (coverUrl && coverUrl.startsWith('http://')) {
                    coverUrl = coverUrl.replace('http://', 'https://');
                }
                
                result.coverImage = coverUrl;
                
                // Get first publication date (not the edition date)
                let publishedYear = 'Unknown';
                if (book.publishedDate) {
                    // publishedDate can be "YYYY", "YYYY-MM", or "YYYY-MM-DD"
                    const yearMatch = book.publishedDate.match(/^(\d{4})/);
                    if (yearMatch) {
                        publishedYear = yearMatch[1];
                    }
                }
                
                result.statistics = {
                    author: book.authors?.join(', ') || 'Unknown',
                    publisher: book.publisher || 'Unknown',
                    publishedYear: publishedYear,
                    series: null,
                    seriesNumber: null,
                    description: book.description || null,
                    averageRating: book.averageRating ? book.averageRating.toFixed(1) : null,
                    ratingsCount: book.ratingsCount || null,
                    pageCount: book.pageCount || null
                };
                
                // Try to extract series info from title or description
                if (book.title) {
                    const seriesMatch = book.title.match(/(.+?)\s*\((.+?)\s*#(\d+)\)/i);
                    if (seriesMatch) {
                        result.statistics.series = seriesMatch[2];
                        result.statistics.seriesNumber = seriesMatch[3];
                    }
                }
                
                // Also check subtitle for series info
                if (book.subtitle) {
                    const subtitleMatch = book.subtitle.match(/(.+?)\s*#(\d+)/i);
                    if (subtitleMatch && !result.statistics.series) {
                        result.statistics.series = subtitleMatch[1];
                        result.statistics.seriesNumber = subtitleMatch[2];
                    }
                }
            } else {
                result.statistics = {
                    note: 'Book not found in database. You can add details manually.'
                };
            }
        } else if (item.type === 'game') {
            // Try Google-based data fetching first
            let found = false;
            
            try {
                // Use DuckDuckGo Instant Answer API (no key required, uses Google data)
                const ddgResponse = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(item.title + ' game')}&format=json&no_html=1&skip_disambig=1`);
                const ddgData = await ddgResponse.json();
                
                if (ddgData.AbstractText) {
                    result.statistics = {
                        description: ddgData.AbstractText,
                        year: ddgData.Answer ? ddgData.Answer.match(/\d{4}/)?.[0] : null,
                        averageRating: null
                    };
                    found = true;
                }
            } catch (e) {
                console.log('DuckDuckGo API failed, trying RAWG...');
            }
            
            // Try RAWG without key (limited but works for some games)
            if (!found) {
                try {
                    const response = await fetch(`https://api.rawg.io/api/games?search=${encodeURIComponent(item.title)}&page_size=1`);
                    const data = await response.json();
                    if (data.results && data.results.length > 0) {
                        const game = data.results[0];
                        result.coverImage = game.background_image || null;
                        result.statistics = {
                            year: game.released ? new Date(game.released).getFullYear().toString() : null,
                            type: game.platforms?.[0]?.platform?.name || 'Computer',
                            genre: game.genres?.map(g => g.name).join(', ') || null,
                            publisher: game.publishers?.[0]?.name || null,
                            developer: game.developers?.[0]?.name || null,
                            averageRating: game.rating ? game.rating.toFixed(1) : null,
                            expectedDuration: game.playtime ? `${game.playtime} hours` : null
                        };
                        found = true;
                    }
                } catch (e) {
                    console.log('RAWG free API failed');
                }
            }
            
            // If free API didn't work and user has key, try with key
            if (!found && libraryData.apiKeys.rawg) {
                try {
                    const response = await fetch(`https://api.rawg.io/api/games?search=${encodeURIComponent(item.title)}&page_size=1&key=${libraryData.apiKeys.rawg}`);
                    const data = await response.json();
                    if (data.results && data.results.length > 0) {
                        const game = data.results[0];
                        result.coverImage = game.background_image || null;
                        result.statistics = {
                            year: game.released ? new Date(game.released).getFullYear().toString() : null,
                            type: game.platforms?.[0]?.platform?.name || 'Computer',
                            genre: game.genres?.map(g => g.name).join(', ') || null,
                            publisher: game.publishers?.[0]?.name || null,
                            developer: game.developers?.[0]?.name || null,
                            averageRating: game.rating ? game.rating.toFixed(1) : null,
                            expectedDuration: game.playtime ? `${game.playtime} hours` : null
                        };
                        found = true;
                    }
                } catch (e) {
                    console.error('RAWG API error:', e);
                }
            }
            
            if (!found) {
                result.statistics = { note: 'Game not found. You can add details manually.' };
            }
        } else if (item.type === 'movie') {
            // Try Google-based data fetching first
            let found = false;
            
            try {
                // Use DuckDuckGo Instant Answer API (no key required, uses Google data)
                const ddgResponse = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(item.title + ' movie')}&format=json&no_html=1&skip_disambig=1`);
                const ddgData = await ddgResponse.json();
                
                if (ddgData.AbstractText) {
                    // Extract year from answer or abstract
                    const yearMatch = ddgData.Answer?.match(/\d{4}/) || ddgData.AbstractText.match(/\d{4}/);
                    result.statistics = {
                        description: ddgData.AbstractText,
                        year: yearMatch ? yearMatch[0] : null,
                        averageRating: null
                    };
                    found = true;
                }
            } catch (e) {
                console.log('DuckDuckGo API failed, trying OMDB...');
            }
            
            // Try OMDB if user has key
            if (!found && libraryData.apiKeys.omdb) {
                try {
                    const response = await fetch(`https://www.omdbapi.com/?t=${encodeURIComponent(item.title)}&apikey=${libraryData.apiKeys.omdb}`);
                    const data = await response.json();
                    if (data.Response === 'True') {
                        result.coverImage = data.Poster && data.Poster !== 'N/A' ? data.Poster : null;
                        const actors = data.Actors ? data.Actors.split(',').slice(0, 5).join(', ') : null;
                        result.statistics = {
                            year: data.Year || null,
                            genre: data.Genre || null,
                            duration: data.Runtime || null,
                            publisher: data.Production || null,
                            director: data.Director || null,
                            actors: actors,
                            averageRating: data.imdbRating && data.imdbRating !== 'N/A' ? data.imdbRating : null
                        };
                        found = true;
                    }
                } catch (e) {
                    console.error('OMDB API error:', e);
                }
            }
            
            // Try free movie API as last resort
            if (!found) {
                try {
                    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(`https://www.omdbapi.com/?t=${item.title}&apikey=demo`)}`;
                    const response = await fetch(proxyUrl);
                    const proxyData = await response.json();
                    if (proxyData.contents) {
                        const data = JSON.parse(proxyData.contents);
                        if (data.Response === 'True') {
                            result.coverImage = data.Poster && data.Poster !== 'N/A' ? data.Poster : null;
                            const actors = data.Actors ? data.Actors.split(',').slice(0, 5).join(', ') : null;
                            result.statistics = {
                                year: data.Year || null,
                                genre: data.Genre || null,
                                duration: data.Runtime || null,
                                publisher: data.Production || null,
                                director: data.Director || null,
                                actors: actors,
                                averageRating: data.imdbRating && data.imdbRating !== 'N/A' ? data.imdbRating : null
                            };
                            found = true;
                        }
                    }
                } catch (e) {
                    console.log('Free movie API failed');
                }
            }
            
            if (!found) {
                result.statistics = { note: 'Movie not found automatically. Add OMDB API key in Settings for better results, or add details manually.' };
            }
        } else {
            // Website/article - try Google-based data fetching
            let found = false;
            
            try {
                // Use DuckDuckGo Instant Answer API (no key required, uses Google data)
                const ddgResponse = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(item.title)}&format=json&no_html=1&skip_disambig=1`);
                const ddgData = await ddgResponse.json();
                
                if (ddgData.AbstractText) {
                    result.statistics = {
                        description: ddgData.AbstractText
                    };
                    found = true;
                } else if (ddgData.Answer) {
                    result.statistics = {
                        description: ddgData.Answer
                    };
                    found = true;
                }
            } catch (e) {
                console.log('DuckDuckGo API failed for website');
            }
            
            // Try to fetch page metadata if it's a URL
            if (!found) {
                try {
                    const url = item.title.startsWith('http') ? item.title : `https://${item.title}`;
                    // Use a CORS proxy to fetch page title and description
                    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
                    const response = await fetch(proxyUrl);
                    const proxyData = await response.json();
                    if (proxyData.contents) {
                        const parser = new DOMParser();
                        const doc = parser.parseFromString(proxyData.contents, 'text/html');
                        const metaDesc = doc.querySelector('meta[name="description"]')?.content;
                        const title = doc.querySelector('title')?.textContent;
                        if (metaDesc || title) {
                            result.statistics = {
                                description: metaDesc || title || 'Website found but no description available.'
                            };
                            found = true;
                        }
                    }
                } catch (e) {
                    console.log('Website metadata fetch failed');
                }
            }
            
            if (!found) {
                result.statistics = { 
                    note: 'Website data not found automatically. You can add a description manually.'
                };
            }
        }
    } catch (error) {
        console.error('API fetch error:', error);
        result.statistics = {
            note: 'Error fetching data. Please try again or add details manually.'
        };
    }
    
    return result;
}

// Display statistics
function displayStatistics(item, stats) {
    const statsEl = document.getElementById('itemStatistics');
    statsEl.innerHTML = '';
    
    if (!stats || Object.keys(stats).length === 0) {
        statsEl.innerHTML = '<p>No statistics available</p>';
        return;
    }
    
    // For websites/articles, only show description
    if (item.type === 'website') {
        if (stats.description) {
            const descDiv = document.createElement('div');
            descDiv.className = 'stat-item';
            descDiv.innerHTML = `<div class="stat-value" style="line-height: 1.6; padding: 15px;">${stats.description}</div>`;
            statsEl.appendChild(descDiv);
        } else {
            statsEl.innerHTML = '<p>No description available</p>';
        }
        return;
    }
    
    const statMap = {
        author: 'Author',
        publisher: 'Publisher',
        publishedYear: 'Published Year',
        year: 'Year',
        released: 'Released',
        series: 'Series',
        seriesNumber: 'Book #',
        rating: 'Rating',
        averageRating: 'Average Rating',
        ratingsCount: 'Ratings Count',
        platforms: 'Platforms',
        genres: 'Genre',
        genre: 'Genre',
        pageCount: 'Pages',
        duration: 'Duration',
        director: 'Director',
        actors: 'Actors',
        type: 'Type',
        developer: 'Developer',
        expectedDuration: 'Expected Duration',
        description: 'Description'
    };
    
    // Special handling for movies
    if (item.type === 'movie') {
        const movieStats = ['year', 'genre', 'duration', 'publisher', 'director', 'actors', 'averageRating'];
        movieStats.forEach(key => {
            if (stats[key]) {
                const statDiv = document.createElement('div');
                statDiv.className = 'stat-item';
                statDiv.innerHTML = `<span class="stat-label">${statMap[key] || key}:</span><span class="stat-value">${stats[key]}</span>`;
                statsEl.appendChild(statDiv);
            }
        });
    }
    // Special handling for games
    else if (item.type === 'game') {
        const gameStats = ['year', 'type', 'genre', 'publisher', 'developer', 'averageRating', 'expectedDuration'];
        gameStats.forEach(key => {
            if (stats[key]) {
                const statDiv = document.createElement('div');
                statDiv.className = 'stat-item';
                statDiv.innerHTML = `<span class="stat-label">${statMap[key] || key}:</span><span class="stat-value">${stats[key]}</span>`;
                statsEl.appendChild(statDiv);
            }
        });
    }
    // Books - show all stats
    else {
        Object.entries(stats).forEach(([key, value]) => {
            if (value && key !== 'note' && key !== 'description') {
                const statDiv = document.createElement('div');
                statDiv.className = 'stat-item';
                statDiv.innerHTML = `<span class="stat-label">${statMap[key] || key}:</span><span class="stat-value">${value}</span>`;
                statsEl.appendChild(statDiv);
            }
        });
        
        if (stats.description) {
            const descDiv = document.createElement('div');
            descDiv.className = 'stat-item';
            descDiv.innerHTML = `<div class="stat-label">Description:</div><div class="stat-value" style="margin-top: 5px; line-height: 1.5;">${stats.description.substring(0, 300)}${stats.description.length > 300 ? '...' : ''}</div>`;
            statsEl.appendChild(descDiv);
        }
    }
    
    // Add manual entry button if needed (for any item type when data is missing)
    const needsManualEntry = stats.note && (
        stats.note.includes('add details manually') || 
        stats.note.includes('add details') ||
        stats.note.includes('not found') ||
        stats.note.includes('unavailable')
    );
    
    if (needsManualEntry) {
        const manualBtn = document.createElement('button');
        manualBtn.className = 'btn btn-primary';
        manualBtn.textContent = 'Add Details Manually';
        manualBtn.style.marginTop = '15px';
        manualBtn.style.marginBottom = '10px';
        manualBtn.onclick = () => showManualEntryForm(item);
        statsEl.appendChild(manualBtn);
    }
    
    // Show note if it exists and we haven't added a manual entry button
    if (stats.note && !needsManualEntry) {
        statsEl.innerHTML += `<p style="color: #666; font-style: italic; margin-top: 10px;">${stats.note}</p>`;
    }
}

// Show manual entry form
function showManualEntryForm(item) {
    // Create a simple form for manual entry
    const statsEl = document.getElementById('itemStatistics');
    statsEl.innerHTML = '<h3>Add Details Manually</h3>';
    
    let fields = [];
    if (item.type === 'movie') {
        fields = ['year', 'genre', 'duration', 'publisher', 'director', 'actors', 'averageRating'];
    } else if (item.type === 'game') {
        fields = ['year', 'type', 'genre', 'publisher', 'developer', 'averageRating', 'expectedDuration'];
    } else if (item.type === 'book') {
        fields = ['author', 'publisher', 'publishedYear', 'series', 'seriesNumber', 'pageCount', 'averageRating', 'description'];
    } else if (item.type === 'website') {
        fields = ['description'];
    }
    
    const form = document.createElement('form');
    form.style.marginTop = '20px';
    
    // Add URL field for all types (at the beginning)
    const urlDiv = document.createElement('div');
    urlDiv.className = 'form-group';
    urlDiv.innerHTML = `
        <label>URL:</label>
        <input type="url" id="manual_url" value="${item.url || ''}" placeholder="https://example.com" style="width: 100%; padding: 12px; border: 2px solid #ddd; border-radius: 8px; font-size: 16px;">
    `;
    form.appendChild(urlDiv);
    
    fields.forEach(field => {
        const div = document.createElement('div');
        div.className = 'form-group';
        const label = field === 'description' ? 'Description' : 
                     field === 'publishedYear' ? 'Published Year' :
                     field === 'seriesNumber' ? 'Book #' :
                     field === 'averageRating' ? 'Average Rating' :
                     field === 'expectedDuration' ? 'Expected Duration' :
                     field.charAt(0).toUpperCase() + field.slice(1);
        
        const inputType = field === 'description' ? 'textarea' : 
                         field === 'year' || field === 'publishedYear' || field === 'pageCount' ? 'number' : 'text';
        
        if (inputType === 'textarea') {
            div.innerHTML = `
                <label>${label}:</label>
                <textarea id="manual_${field}" rows="4" style="width: 100%; padding: 12px; border: 2px solid #ddd; border-radius: 8px; font-size: 16px; font-family: inherit;">${item.statistics?.[field] || ''}</textarea>
            `;
        } else {
            div.innerHTML = `
                <label>${label}:</label>
                <input type="${inputType}" id="manual_${field}" value="${item.statistics?.[field] || ''}" style="width: 100%; padding: 12px; border: 2px solid #ddd; border-radius: 8px; font-size: 16px;">
            `;
        }
        form.appendChild(div);
    });
    
    const buttonContainer = document.createElement('div');
    buttonContainer.style.display = 'flex';
    buttonContainer.style.gap = '10px';
    buttonContainer.style.marginTop = '20px';
    
    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn btn-primary';
    saveBtn.textContent = 'Save';
    saveBtn.onclick = () => {
        const newStats = {};
        fields.forEach(field => {
            const input = document.getElementById(`manual_${field}`);
            const value = input ? input.value.trim() : '';
            if (value) newStats[field] = value;
        });
        
        // Handle URL separately
        const urlInput = document.getElementById('manual_url');
        if (urlInput) {
            const urlValue = urlInput.value.trim();
            item.url = urlValue || null;
        }
        
        item.statistics = { ...item.statistics, ...newStats };
        saveLibraryData();
        displayStatistics(item, item.statistics);
        
        // Update URL display
        const urlSection = document.getElementById('itemUrlSection');
        const urlLink = document.getElementById('itemUrlLink');
        if (item.url) {
            urlLink.href = item.url;
            urlLink.textContent = '🔗 ' + (item.url.length > 50 ? item.url.substring(0, 50) + '...' : item.url);
            urlSection.style.display = 'block';
        } else {
            urlSection.style.display = 'none';
        }
    };
    
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn-secondary';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.onclick = () => displayStatistics(item, item.statistics);
    
    buttonContainer.appendChild(saveBtn);
    buttonContainer.appendChild(cancelBtn);
    form.appendChild(buttonContainer);
    statsEl.appendChild(form);
}

// Star rating
function updateStarRating(itemId, rating) {
    const stars = document.querySelectorAll('#itemRating .star');
    
    // Remove all existing click handlers
    stars.forEach(star => {
        star.replaceWith(star.cloneNode(true));
    });
    
    const newStars = document.querySelectorAll('#itemRating .star');
    
    // Update visual state
    newStars.forEach((star, index) => {
        const starRating = parseInt(star.dataset.rating);
        if (starRating <= rating) {
            star.classList.add('active');
            star.textContent = '★';
        } else {
            star.classList.remove('active');
            star.textContent = '☆';
        }
    });
    
    // Add click handlers
    newStars.forEach(star => {
        star.addEventListener('click', () => {
            const newRating = parseInt(star.dataset.rating);
            const item = libraryData.items.find(i => i.id === itemId);
            if (item) {
                item.rating = newRating;
                saveLibraryData();
                updateStarRating(itemId, newRating);
            }
        });
    });
}

// Reading tracker setup
function setupReadingTracker() {
    const trackerBtn = document.getElementById('readingTrackerBtn');
    const startBtn = document.getElementById('startReadingBtn');
    const stopBtn = document.getElementById('stopReadingBtn');
    const setPagesBtn = document.getElementById('setPagesBtn');
    const updatePageBtn = document.getElementById('updatePageBtn');
    const backToStatsBtn = document.getElementById('backToStatsBtn');
    
    trackerBtn.addEventListener('click', () => {
        const itemId = trackerBtn.dataset.itemId;
        if (itemId) {
            const item = libraryData.items.find(i => i.id === itemId);
            if (item) {
                loadReadingTracker(item);
                document.getElementById('itemStatistics').style.display = 'none';
                document.getElementById('readingTracker').style.display = 'block';
            }
        }
    });
    
    backToStatsBtn.addEventListener('click', () => {
        document.getElementById('itemStatistics').style.display = 'block';
        document.getElementById('readingTracker').style.display = 'none';
    });
    
    startBtn.addEventListener('click', () => {
        const itemId = document.getElementById('itemDetailsTitle').dataset.itemId;
        if (itemId) {
            startReadingSession(itemId);
        }
    });
    
    stopBtn.addEventListener('click', () => {
        stopReadingSession();
    });
    
    setPagesBtn.addEventListener('click', () => {
        const itemId = document.getElementById('itemDetailsTitle').dataset.itemId;
        const totalPages = parseInt(document.getElementById('totalPages').value);
        if (itemId && totalPages > 0) {
            const item = libraryData.items.find(i => i.id === itemId);
            if (item) {
                item.totalPages = totalPages;
                saveLibraryData();
                loadReadingTracker(item);
            }
        }
    });
    
    updatePageBtn.addEventListener('click', () => {
        const itemId = document.getElementById('itemDetailsTitle').dataset.itemId;
        const currentPage = parseInt(document.getElementById('currentPage').value);
        if (itemId && currentPage >= 0) {
            const item = libraryData.items.find(i => i.id === itemId);
            if (item) {
                item.currentPage = currentPage;
                saveLibraryData();
                loadReadingTracker(item);
            }
        }
    });
    
    // Cover selection handlers
    setupCoverSelection();
}

// Game tracker setup
function setupGameTracker() {
    const gameTrackerBtn = document.getElementById('gameTrackerBtn');
    const startGameBtn = document.getElementById('startGameBtn');
    const stopGameBtn = document.getElementById('stopGameBtn');
    const backToStatsBtnGame = document.getElementById('backToStatsBtnGame');
    
    gameTrackerBtn.addEventListener('click', () => {
        const itemId = gameTrackerBtn.dataset.itemId;
        if (itemId) {
            const item = libraryData.items.find(i => i.id === itemId);
            if (item) {
                loadGameTracker(item);
                document.getElementById('itemStatistics').style.display = 'none';
                document.getElementById('gameTracker').style.display = 'block';
            }
        }
    });
    
    backToStatsBtnGame.addEventListener('click', () => {
        document.getElementById('itemStatistics').style.display = 'block';
        document.getElementById('gameTracker').style.display = 'none';
    });
    
    startGameBtn.addEventListener('click', () => {
        const itemId = document.getElementById('itemDetailsTitle').dataset.itemId;
        if (itemId) {
            startGameSession(itemId);
        }
    });
    
    stopGameBtn.addEventListener('click', () => {
        stopGameSession();
    });
}

// Load game tracker
function loadGameTracker(item) {
    document.getElementById('itemDetailsTitle').dataset.itemId = item.id;
    
    const totalTime = item.totalGameTime || 0;
    const hours = Math.floor(totalTime / 3600);
    const minutes = Math.floor((totalTime % 3600) / 60);
    document.getElementById('gameTime').textContent = 
        `Time spent: ${hours} hours ${minutes} minutes`;
    
    // Check if there's an active session
    if (currentReadingSession && currentReadingSession.itemId === item.id && currentReadingSession.type === 'game') {
        document.getElementById('startGameBtn').style.display = 'none';
        document.getElementById('stopGameBtn').style.display = 'inline-block';
    } else {
        document.getElementById('startGameBtn').style.display = 'inline-block';
        document.getElementById('stopGameBtn').style.display = 'none';
    }
}

// Start game session
function startGameSession(itemId) {
    if (currentReadingSession) {
        if (currentReadingSession.type === 'game') {
            stopGameSession();
        } else {
            stopReadingSession();
        }
    }
    
    currentReadingSession = {
        itemId: itemId,
        startTime: Date.now(),
        type: 'game'
    };
    
    document.getElementById('startGameBtn').style.display = 'none';
    document.getElementById('stopGameBtn').style.display = 'inline-block';
    
    // Update time display every minute
    const timeInterval = setInterval(() => {
        if (!currentReadingSession || currentReadingSession.itemId !== itemId || currentReadingSession.type !== 'game') {
            clearInterval(timeInterval);
            return;
        }
        
        const elapsed = Math.floor((Date.now() - currentReadingSession.startTime) / 1000);
        const item = libraryData.items.find(i => i.id === itemId);
        if (item) {
            const totalTime = (item.totalGameTime || 0) + elapsed;
            const hours = Math.floor(totalTime / 3600);
            const minutes = Math.floor((totalTime % 3600) / 60);
            document.getElementById('gameTime').textContent = 
                `Time spent: ${hours} hours ${minutes} minutes (playing now...)`;
        }
    }, 60000);
}

// Stop game session
function stopGameSession() {
    if (!currentReadingSession || currentReadingSession.type !== 'game') return;
    
    const item = libraryData.items.find(i => i.id === currentReadingSession.itemId);
    if (item) {
        const elapsed = Math.floor((Date.now() - currentReadingSession.startTime) / 1000);
        item.totalGameTime = (item.totalGameTime || 0) + elapsed;
        saveLibraryData();
        loadGameTracker(item);
    }
    
    currentReadingSession = null;
    document.getElementById('startGameBtn').style.display = 'inline-block';
    document.getElementById('stopGameBtn').style.display = 'none';
}

// Setup review functionality
function setupReview() {
    // This is called once on init
}

function setupReviewForItem(item) {
    const toggleBtn = document.getElementById('toggleReviewBtn');
    const reviewContainer = document.getElementById('reviewContainer');
    const reviewTextarea = document.getElementById('itemReview');
    const saveReviewBtn = document.getElementById('saveReviewBtn');
    
    // Initialize review if it doesn't exist
    if (!item.review) {
        item.review = '';
    }
    
    // Load existing review
    reviewTextarea.value = item.review || '';
    reviewContainer.style.display = 'none';
    
    // Toggle review visibility
    toggleBtn.onclick = () => {
        const isVisible = reviewContainer.style.display !== 'none';
        reviewContainer.style.display = isVisible ? 'none' : 'block';
        toggleBtn.textContent = isVisible ? '💭 Add Your Thoughts' : '💭 Hide Thoughts';
        if (!isVisible) {
            reviewTextarea.focus();
        }
    };
    
    // Update button text if review exists
    if (item.review && item.review.trim()) {
        toggleBtn.textContent = '💭 Edit Your Thoughts';
    } else {
        toggleBtn.textContent = '💭 Add Your Thoughts';
    }
    
    // Save review
    saveReviewBtn.onclick = () => {
        const itemId = document.getElementById('itemDetailsTitle').dataset.itemId || document.getElementById('manualEntryBtn').dataset.itemId;
        const item = libraryData.items.find(i => i.id === itemId);
        if (item) {
            item.review = reviewTextarea.value.trim();
            saveLibraryData();
            toggleBtn.textContent = item.review ? '💭 Edit Your Thoughts' : '💭 Add Your Thoughts';
        }
    };
}

// Initialize library ID
function initializeLibraryId() {
    if (!libraryData.libraryId) {
        libraryData.libraryId = 'lib_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
        saveLibraryData();
    }
}

// Setup sharing functionality
function setupSharing() {
    const shareBtn = document.getElementById('shareLibraryBtn');
    const shareModal = document.getElementById('shareLibraryModal');
    const exportBtn = document.getElementById('exportLibraryBtn');
    const importBtn = document.getElementById('importLibraryBtn');
    const importFile = document.getElementById('importLibraryFile');
    const libraryIdInput = document.getElementById('libraryId');
    const copyIdBtn = document.getElementById('copyLibraryIdBtn');
    const joinIdInput = document.getElementById('joinLibraryId');
    const joinBtn = document.getElementById('joinLibraryBtn');
    
    shareBtn.addEventListener('click', () => {
        libraryIdInput.value = libraryData.libraryId || 'Not generated';
        shareModal.style.display = 'block';
    });
    
    exportBtn.addEventListener('click', () => {
        const dataStr = JSON.stringify(libraryData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `library_${libraryData.libraryName.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.json`;
        link.click();
        URL.revokeObjectURL(url);
    });
    
    importBtn.addEventListener('click', () => {
        const file = importFile.files[0];
        if (!file) {
            alert('Please select a file to import');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                
                // Merge imported data
                if (importedData.items) {
                    importedData.items.forEach(importedItem => {
                        const existingIndex = libraryData.items.findIndex(item => item.id === importedItem.id);
                        if (existingIndex >= 0) {
                            // Merge with existing
                            libraryData.items[existingIndex] = { ...libraryData.items[existingIndex], ...importedItem };
                        } else {
                            // Add new item
                            libraryData.items.push(importedItem);
                        }
                    });
                }
                
                if (importedData.shelves) {
                    importedData.shelves.forEach(shelf => {
                        if (!libraryData.shelves.includes(shelf)) {
                            libraryData.shelves.push(shelf);
                        }
                    });
                }
                
                saveLibraryData();
                renderShelves();
                renderItems();
                alert('Library imported successfully!');
                shareModal.style.display = 'none';
            } catch (error) {
                alert('Error importing library: ' + error.message);
            }
        };
        reader.readAsText(file);
    });
    
    copyIdBtn.addEventListener('click', () => {
        libraryIdInput.select();
        document.execCommand('copy');
        copyIdBtn.textContent = 'Copied!';
        setTimeout(() => {
            copyIdBtn.textContent = 'Copy';
        }, 2000);
    });
    
    joinBtn.addEventListener('click', () => {
        const joinId = joinIdInput.value.trim();
        if (joinId) {
            libraryData.sharedLibraryId = joinId;
            saveLibraryData();
            document.getElementById('syncStatusText').textContent = `Connected to: ${joinId}`;
            alert('Joined library! Changes will sync automatically.');
        }
    });
    
    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target === shareModal) {
            shareModal.style.display = 'none';
        }
    });
}

// Sync library with shared library (using localStorage as simple sync mechanism)
function startSync() {
    if (syncInterval) clearInterval(syncInterval);
    
    syncInterval = setInterval(() => {
        if (libraryData.sharedLibraryId && !isSyncing) {
            syncLibrary();
        }
    }, 3000); // Sync every 3 seconds
}

function syncLibrary() {
    if (isSyncing) return;
    isSyncing = true;
    
    const syncKey = `shared_library_${libraryData.sharedLibraryId}`;
    const remoteData = localStorage.getItem(syncKey);
    
    if (remoteData) {
        try {
            const remoteLibrary = JSON.parse(remoteData);
            
            // Merge remote changes
            if (remoteLibrary.items) {
                remoteLibrary.items.forEach(remoteItem => {
                    const localItem = libraryData.items.find(item => item.id === remoteItem.id);
                    if (localItem) {
                        // Merge if remote is newer (simple timestamp check)
                        if (remoteItem.lastModified > (localItem.lastModified || 0)) {
                            Object.assign(localItem, remoteItem);
                        }
                    } else {
                        libraryData.items.push(remoteItem);
                    }
                });
            }
            
            // Update local items with lastModified
            libraryData.items.forEach(item => {
                if (!item.lastModified) {
                    item.lastModified = Date.now();
                }
            });
            
            saveLibraryData();
            renderItems();
        } catch (e) {
            console.error('Sync error:', e);
        }
    }
    
    // Push local changes
    libraryData.items.forEach(item => {
        item.lastModified = Date.now();
    });
    localStorage.setItem(syncKey, JSON.stringify(libraryData));
    
    document.getElementById('syncStatusText').textContent = `Synced: ${new Date().toLocaleTimeString()}`;
    isSyncing = false;
}


// Setup cover selection
function setupCoverSelection() {
    const selectCoverBtn = document.getElementById('selectCoverBtn');
    const coverModal = document.getElementById('coverSelectionModal');
    const setImageUrlBtn = document.getElementById('setImageUrlBtn');
    const setEmojiBtn = document.getElementById('setEmojiBtn');
    const setUploadedImageBtn = document.getElementById('setUploadedImageBtn');
    
    selectCoverBtn.addEventListener('click', () => {
        coverModal.style.display = 'block';
    });
    
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', (e) => {
            if (e.target.closest('#coverSelectionModal')) {
                coverModal.style.display = 'none';
            }
        });
    });
    
    setImageUrlBtn.addEventListener('click', () => {
        const url = document.getElementById('coverImageUrl').value;
        if (url) {
            setCoverImage(url);
            coverModal.style.display = 'none';
        }
    });
    
    setEmojiBtn.addEventListener('click', () => {
        const emoji = document.getElementById('coverEmoji').value;
        if (emoji) {
            // Create emoji as image using canvas or data URL
            setCoverEmoji(emoji);
            coverModal.style.display = 'none';
        }
    });
    
    setUploadedImageBtn.addEventListener('click', () => {
        const fileInput = document.getElementById('coverImageUpload');
        const file = fileInput.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                setCoverImage(e.target.result);
                coverModal.style.display = 'none';
            };
            reader.readAsDataURL(file);
        }
    });
}

// Set cover image
function setCoverImage(imageSrc) {
    const itemId = document.getElementById('itemDetailsTitle').dataset.itemId || document.getElementById('manualEntryBtn').dataset.itemId;
    if (!itemId) return;
    
    const item = libraryData.items.find(i => i.id === itemId);
    if (item) {
        item.coverImage = imageSrc;
        saveLibraryData();
        
        const coverImg = document.getElementById('itemCoverImage');
        coverImg.src = imageSrc;
        coverImg.onload = () => {
            document.getElementById('itemLoading').style.display = 'none';
            document.getElementById('coverNotFound').style.display = 'none';
            coverImg.style.display = 'block';
            coverImg.classList.add('loaded');
            document.getElementById('changeCoverBtn').style.display = 'block';
        };
        
        renderItems();
    }
}

// Set cover emoji
function setCoverEmoji(emoji) {
    // Create a canvas with emoji as cover
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 450;
    const ctx = canvas.getContext('2d');
    
    // Background
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw emoji
    ctx.font = '200px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, canvas.width / 2, canvas.height / 2);
    
    const dataUrl = canvas.toDataURL();
    setCoverImage(dataUrl);
}

// Load reading tracker data
function loadReadingTracker(item) {
    document.getElementById('itemDetailsTitle').dataset.itemId = item.id;
    // Remember total pages - don't clear if already set
    if (item.totalPages) {
        document.getElementById('totalPages').value = item.totalPages;
    } else {
        document.getElementById('totalPages').value = '';
    }
    document.getElementById('currentPage').value = item.currentPage || 0;
    
    const totalPages = item.totalPages || 0;
    const currentPage = item.currentPage || 0;
    const progress = totalPages > 0 ? Math.round((currentPage / totalPages) * 100) : 0;
    document.getElementById('pageProgress').textContent = 
        `Progress: ${currentPage} / ${totalPages} pages (${progress}%)`;
    
    const totalTime = item.totalReadingTime || 0;
    const hours = Math.floor(totalTime / 3600);
    const minutes = Math.floor((totalTime % 3600) / 60);
    document.getElementById('readingTime').textContent = 
        `Time spent: ${hours} hours ${minutes} minutes`;
    
    // Check if there's an active session
    if (currentReadingSession && currentReadingSession.itemId === item.id) {
        document.getElementById('startReadingBtn').style.display = 'none';
        document.getElementById('stopReadingBtn').style.display = 'inline-block';
    } else {
        document.getElementById('startReadingBtn').style.display = 'inline-block';
        document.getElementById('stopReadingBtn').style.display = 'none';
    }
}

// Start reading session
function startReadingSession(itemId) {
    if (currentReadingSession) {
        if (currentReadingSession.type === 'game') {
            stopGameSession();
        } else {
            stopReadingSession();
        }
    }
    
    currentReadingSession = {
        itemId: itemId,
        startTime: Date.now(),
        type: 'book'
    };
    
    document.getElementById('startReadingBtn').style.display = 'none';
    document.getElementById('stopReadingBtn').style.display = 'inline-block';
    
    // Update time display every minute
    const timeInterval = setInterval(() => {
        if (!currentReadingSession || currentReadingSession.itemId !== itemId) {
            clearInterval(timeInterval);
            return;
        }
        
        const elapsed = Math.floor((Date.now() - currentReadingSession.startTime) / 1000);
        const item = libraryData.items.find(i => i.id === itemId);
        if (item) {
            const totalTime = (item.totalReadingTime || 0) + elapsed;
            const hours = Math.floor(totalTime / 3600);
            const minutes = Math.floor((totalTime % 3600) / 60);
            document.getElementById('readingTime').textContent = 
                `Time spent: ${hours} hours ${minutes} minutes (reading now...)`;
        }
    }, 60000);
}

// Stop reading session
function stopReadingSession() {
    if (!currentReadingSession || currentReadingSession.type === 'game') return;
    
    const item = libraryData.items.find(i => i.id === currentReadingSession.itemId);
    if (item) {
        const elapsed = Math.floor((Date.now() - currentReadingSession.startTime) / 1000);
        item.totalReadingTime = (item.totalReadingTime || 0) + elapsed;
        saveLibraryData();
        loadReadingTracker(item);
    }
    
    currentReadingSession = null;
    document.getElementById('startReadingBtn').style.display = 'inline-block';
    document.getElementById('stopReadingBtn').style.display = 'none';
}

// Setup drag and drop
function setupDragAndDrop() {
    const books = document.querySelectorAll('.book');
    const containers = document.querySelectorAll('.books-container');

    books.forEach(book => {
        book.addEventListener('dragstart', handleDragStart);
        book.addEventListener('dragend', handleDragEnd);
    });

    containers.forEach(container => {
        container.addEventListener('dragover', handleDragOver);
        container.addEventListener('drop', handleDrop);
        container.addEventListener('dragenter', handleDragEnter);
        container.addEventListener('dragleave', handleDragLeave);
    });
}

// Drag handlers
let draggedElement = null;

function handleDragStart(e) {
    draggedElement = this;
    this.classList.add('grabbing');
    setTimeout(() => {
        this.classList.add('dragging');
        this.classList.remove('grabbing');
    }, 50);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.outerHTML);
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
    this.classList.remove('grabbing');
    document.querySelectorAll('.books-container').forEach(container => {
        container.classList.remove('drag-over');
    });
}

function handleDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }
    e.dataTransfer.dropEffect = 'move';
    return false;
}

function handleDragEnter(e) {
    this.classList.add('drag-over');
}

function handleDragLeave(e) {
    this.classList.remove('drag-over');
}

function handleDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }

    if (draggedElement !== null) {
        const itemId = draggedElement.dataset.itemId;
        const newShelf = this.dataset.shelf;

        // Update item shelf in data
        const item = libraryData.items.find(i => i.id === itemId);
        if (item) {
            item.shelf = newShelf;
            saveLibraryData();
        }

        // Move element to new container
        this.appendChild(draggedElement);
        this.classList.remove('drag-over');
    }

    return false;
}
