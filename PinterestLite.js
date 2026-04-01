const grid = document.getElementById('pin-container');
const modal = document.getElementById('image-modal');
const modalContent = document.getElementById('modal-content');
const modalImg = document.getElementById('full-img');
const modalSuggestions = document.getElementById('modal-suggestions');
const viewTitle = document.getElementById('view-title');
const searchInput = document.getElementById('search-input');
const boardSelect = document.getElementById('board-select');

let userDB = JSON.parse(localStorage.getItem('pLiteDB')) || { allSaved: {}, boards: ["Unorganized"], history: [] };

// 1. SYNC LOADING OF PICTURES 
async function loadPins(targetGrid, count, mode = 'random', query = '') {
    const promises = [];
    const loader = document.getElementById('scroll-trigger');
    
    loader.style.display = (viewTitle.innerText === "Home Feed") ? "block" : "none";

    for (let i = 0; i < count; i++) {
        let seed;
        if (query) {
            
            let hash = 0;
            for (let char of query) hash = ((hash << 5) - hash) + char.charCodeAt(0);
            seed = Math.abs(hash) + i;
        } else {
            seed = Math.floor(Math.random() * 100000);
        }

        const h = [400, 500, 600, 450, 700][seed % 5];
        const url = `https://picsum.photos/seed/${seed}/400/${h}`;
        
        const pin = document.createElement('div');
        pin.className = 'pin';
        pin.innerHTML = `
            <img src="${url}" onclick="expandImage('${url}')">
            <div class="pin-overlay">
                <button class="btn-save-mini" onclick="directSave('${url}', event)">
                    <i class="fas fa-bookmark"></i> Save
                </button>
            </div>
        `;
        
        const img = pin.querySelector('img');
        const p = new Promise(resolve => {
            img.onload = () => resolve(pin);
            img.onerror = () => resolve(null);
        });
        promises.push(p);
    }

    const loadedPins = await Promise.all(promises);
    loadedPins.forEach(pin => {
        if (pin) {
            targetGrid.appendChild(pin);
            setTimeout(() => {
                const img = pin.querySelector('img');
                if (img) img.classList.add('loaded');
            }, 50);
        }
    });
}

function directSave(url, e) {
    e.stopPropagation(); 
    if (!userDB.allSaved[url]) {
        userDB.allSaved[url] = "Unorganized";
        saveDB();
        
        const btn = e.currentTarget;
        const originalContent = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-check"></i> Saved';
        btn.style.background = "#333";
        setTimeout(() => {
            btn.innerHTML = originalContent;
            btn.style.background = "var(--accent)";
        }, 2000);
    } else {
        alert("Already saved to Unorganized!");
    }
}

// 2. DOWNLOAD & SHARE 
function downloadImage() {
    const imageUrl = modalImg.src;
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `PinterestLite_Pin_${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

async function shareImage() {
    const shareData = { title: 'Check out this Pin!', url: modalImg.src };
    try {
        if (navigator.share) await navigator.share(shareData);
        else {
            await navigator.clipboard.writeText(modalImg.src);
            alert("Link copied to clipboard!");
        }
    } catch (err) { console.log("Share failed", err); }
}

// 3. MODAL LOGIC
function expandImage(url) {
    modal.style.display = "block";
    modalImg.src = url;
    document.body.style.overflow = 'hidden';
    modalContent.style.transform = "translateY(0)";
    
    const isProfile = viewTitle.innerText.includes("Saved") || userDB.boards.includes(viewTitle.innerText);
    document.getElementById('modal-suggestions-container').style.display = isProfile ? 'none' : 'block';
    
    if (!isProfile) {
        modalSuggestions.innerHTML = '';
        loadPins(modalSuggestions, 10, 'algo');
    }

    const btn = document.getElementById('modal-save-btn');
    btn.innerText = userDB.allSaved[url] ? "Unsave" : "Save";
    btn.style.background = userDB.allSaved[url] ? "#333" : "var(--accent)";

    populateBoardSelect(url);
}

function closeModal() {
    modalContent.style.transform = "translateY(100vh)";
    setTimeout(() => {
        modal.style.display = "none";
        document.body.style.overflow = 'auto';
    }, 300);
}

// 4. PROFILE & COLLECTION BOARDS 
function showProfile() {
    viewTitle.innerText = "Your Collections";
    grid.innerHTML = '';
    document.getElementById('profile-tools').style.display = 'flex';
    document.getElementById('toggle-saved-btn').style.display = 'block';
    document.getElementById('back-to-boards').style.display = 'none';
    document.getElementById('scroll-trigger').style.display = 'none'; 

    if (userDB.boards.length === 0) {
        grid.innerHTML = '<div class="centered-title" style="grid-column: 1/-1; opacity: 0.5; margin-top: 50px;">Collection Empty</div>';
    } else {
        renderBoardsGrid();
    }
}

function showAllSaved() {
    viewTitle.innerText = "All Saved Pins";
    grid.innerHTML = '';
    document.getElementById('toggle-saved-btn').style.display = 'none';
    document.getElementById('back-to-boards').style.display = 'block';
    document.getElementById('scroll-trigger').style.display = 'none';

    const savedUrls = Object.keys(userDB.allSaved);
    if (savedUrls.length === 0) {
        grid.innerHTML = '<div class="centered-title" style="grid-column: 1/-1; opacity: 0.5; margin-top: 50px;">Saved Pins Empty</div>';
    } else {
        savedUrls.forEach(url => {
            const pin = document.createElement('div');
            pin.className = 'pin';
            pin.innerHTML = `<img src="${url}" class="loaded" onclick="expandImage('${url}')">`;
            grid.appendChild(pin);
        });
    }
}

function renderBoardsGrid() {
    userDB.boards.forEach(name => {
        let cover = 'https://picsum.photos/400/400?blur=10';
        let pinCount = 0;
        for (let url in userDB.allSaved) { 
            if(userDB.allSaved[url] === name) { 
                cover = url; 
                pinCount++;
            } 
        }
        const board = document.createElement('div');
        board.className = 'pin';
        board.innerHTML = `
            <img src="${cover}" style="filter: brightness(0.6);" class="loaded">
            <div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; color:white; font-weight:bold;">
                <span style="font-size:1.4rem;">${name}</span>
                <span style="font-size:0.8rem; font-weight:normal;">${pinCount} Pins</span>
            </div>
        `;
        board.onclick = () => showPinsInBoard(name);
        grid.appendChild(board);
    });
}

function showPinsInBoard(name) {
    viewTitle.innerText = name;
    grid.innerHTML = '';
    document.getElementById('back-to-boards').style.display = 'block';
    document.getElementById('toggle-saved-btn').style.display = 'none';
    document.getElementById('scroll-trigger').style.display = 'none';
    
    let hasPins = false;
    for (let url in userDB.allSaved) {
        if (userDB.allSaved[url] === name) {
            hasPins = true;
            const pin = document.createElement('div');
            pin.className = 'pin';
            pin.innerHTML = `<img src="${url}" class="loaded" onclick="expandImage('${url}')">`;
            grid.appendChild(pin);
        }
    }
    if (!hasPins) {
        grid.innerHTML = '<div class="centered-title" style="grid-column: 1/-1; opacity: 0.5; margin-top: 50px;">This board is empty</div>';
    }
}

// 5. INITIALIZATION & SEARCH
function populateBoardSelect(url) {
    boardSelect.innerHTML = '';
    userDB.boards.forEach(b => {
        const opt = document.createElement('option');
        opt.value = b; opt.innerText = b;
        if (userDB.allSaved[url] === b) opt.selected = true;
        boardSelect.appendChild(opt);
    });
}

function confirmSave() {
    const url = modalImg.src;
    const btn = document.getElementById('modal-save-btn');
    if (userDB.allSaved[url]) {
        delete userDB.allSaved[url];
        btn.innerText = 'Save';
        btn.style.background = "var(--accent)";
        if (viewTitle.innerText !== "Home Feed" && !viewTitle.innerText.startsWith("Search")) {
            viewTitle.innerText === "All Saved Pins" ? showAllSaved() : showPinsInBoard(viewTitle.innerText);
        }
    } else {
        userDB.allSaved[url] = boardSelect.value;
        btn.innerHTML = '<i class="fas fa-check"></i> Saved';
        btn.style.background = "#333";
        setTimeout(() => btn.innerText = 'Unsave', 1500);
    }
    saveDB();
}

function createBoard() {
    const n = prompt("Board name:");
    if (n && !userDB.boards.includes(n)) { userDB.boards.push(n); saveDB(); showProfile(); }
}

function saveDB() { localStorage.setItem('pLiteDB', JSON.stringify(userDB)); }

function refreshHome() {
    viewTitle.innerText = "Home Feed";
    grid.innerHTML = '';
    document.getElementById('profile-tools').style.display = 'none';
    document.getElementById('scroll-trigger').style.display = 'block';
    loadPins(grid, 20, 'algo');
}

searchInput.addEventListener('keypress', e => {
    if (e.key === 'Enter' && searchInput.value.trim() !== "") {
        const query = searchInput.value.trim();
        viewTitle.innerText = `Search: ${query}`;
        grid.innerHTML = '';
        document.getElementById('profile-tools').style.display = 'none';
        loadPins(grid, 20, 'search', query);
    }
});

document.getElementById('theme-toggle').onclick = () => {
    const isD = document.body.getAttribute('data-theme') === 'dark';
    document.body.setAttribute('data-theme', isD ? 'light' : 'dark');
};

const obs = new IntersectionObserver(e => {
    if (e[0].isIntersecting && viewTitle.innerText === "Home Feed") loadPins(grid, 10, 'algo');
});
obs.observe(document.getElementById('scroll-trigger'));

function closeOnOverlay(e) { if(e.target === modal) closeModal(); }

refreshHome();