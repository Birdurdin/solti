// Oyun verileri
let balance = 0;
let baseMiningRate = 0.000034234; // Başlangıç hızı
let currentMiningRate = baseMiningRate;
let activeMinerIndex = -1; // Aktif miner indeksi
let nextAvailableMinerIndex = 0; // Sıradaki miner indeksi
let selectedExchange = ''; // Seçilen borsa

// Renk Patlatma Oyunu Verileri
const GRID_SIZE = 8;
const COLORS = 5;
const MATCH_MIN = 5;
const SCORE_PER_CELL = 0.00005; // Her hücre için skor
let gameGrid = [];
let gameScore = 0;
let lives = 3;
let lifeTimers = [null, null, null]; // Her can için timer
let gameInterval = null;

const miningDevices = [
    { id: 1, name: "Solit Miner 1", cost: 1.0, rateIncrease: 0.0054312, icon: "fas fa-hammer" },
    { id: 2, name: "Solit Miner 2", cost: 5.0, rateIncrease: 0.027156, icon: "fas fa-tools" },
    { id: 3, name: "Solit Miner 3", cost: 10.0, rateIncrease: 0.054312, icon: "fas fa-cog" },
    { id: 4, name: "Solit Miner 4", cost: 25.0, rateIncrease: 0.13578, icon: "fas fa-microchip" },
    { id: 5, name: "Solit Miner 5", cost: 50.0, rateIncrease: 0.27156, icon: "fas fa-server" },
    { id: 6, name: "Solit Miner 6", cost: 100.0, rateIncrease: 0.54312, icon: "fas fa-industry" },
    { id: 7, name: "Solit Miner 7", cost: 250.0, rateIncrease: 1.3578, icon: "fas fa-satellite-dish" },
    { id: 8, name: "Solit Miner 8", cost: 500.0, rateIncrease: 2.7156, icon: "fas fa-network-wired" },
    { id: 9, name: "Solit Miner 9", cost: 1000.0, rateIncrease: 5.4312, icon: "fas fa-rocket" },
    { id: 10, name: "Solit Miner 10", cost: 2500.0, rateIncrease: 13.578, icon: "fas fa-space-shuttle" }
];

// DOM elementleri
const balanceElement = document.getElementById('balance');
const balanceMiningElement = document.getElementById('balance-mining');
const miningRateElement = document.getElementById('mining-rate');
const miningRateMiningElement = document.getElementById('mining-rate-mining');
const miningDevicesContainer = document.getElementById('mining-devices');
const interstitialAd = document.getElementById('interstitial-ad');
const closeAdButton = document.getElementById('close-ad');
const notification = document.getElementById('notification');
const connectWalletButton = document.getElementById('connect-wallet');
const walletModal = document.getElementById('wallet-modal');
const closeWalletButton = document.getElementById('close-wallet');
const walletNameElement = document.getElementById('wallet-name');
const walletAddressElement = document.getElementById('wallet-address');
const exchangeButtons = document.querySelectorAll('.exchange-button');

// Kullanıcı ID elementleri
const userIdElement = document.getElementById('user-id');
const userIdMiningElement = document.getElementById('user-id-mining');
const userIdSettingsElement = document.getElementById('user-id-settings');
const copyIdButton = document.getElementById('copy-id');
const copyIdMiningButton = document.getElementById('copy-id-mining');
const copyIdSettingsButton = document.getElementById('copy-id-settings');

// Navigasyon elementleri
const homeNav = document.getElementById('home-nav');
const miningNav = document.getElementById('mining-nav');
const settingsNav = document.getElementById('settings-nav');
const homeScreen = document.getElementById('home-screen');
const miningScreen = document.getElementById('mining-screen');
const settingsScreen = document.getElementById('settings-screen');

// Renk Patlatma Oyunu Elementleri
const honeycombGrid = document.getElementById('honeycomb-grid');
const gameScoreElement = document.getElementById('game-score');
const livesContainer = document.getElementById('lives-container');
const gameContainer = document.querySelector('.app-container');
const gameArea = document.getElementById('game-area');
const noLivesContainer = document.getElementById('no-lives-container');

// Ayarlar elementleri
const soundToggle = document.getElementById('sound-toggle');
const notificationToggle = document.getElementById('notification-toggle');
const syncToggle = document.getElementById('sync-toggle');

// Oyun durumunu kaydetme ve yükleme fonksiyonları
function saveGameState() {
    const gameState = {
        balance: balance,
        currentMiningRate: currentMiningRate,
        activeMinerIndex: activeMinerIndex,
        nextAvailableMinerIndex: nextAvailableMinerIndex,
        gameScore: gameScore,
        lives: lives,
        gameGrid: gameGrid,
        selectedExchange: selectedExchange,
        lifeTimers: lifeTimers.map(timer => timer ? {
            startTime: Date.now(),
            remainingTime: getRemainingTime(timer)
        } : null)
    };
    
    localStorage.setItem('solitMineGameState', JSON.stringify(gameState));
}

function loadGameState() {
    const savedState = localStorage.getItem('solitMineGameState');
    
    if (savedState) {
        const gameState = JSON.parse(savedState);
        
        balance = gameState.balance || 0;
        currentMiningRate = gameState.currentMiningRate || baseMiningRate;
        activeMinerIndex = gameState.activeMinerIndex || -1;
        nextAvailableMinerIndex = gameState.nextAvailableMinerIndex || 0;
        gameScore = gameState.gameScore || 0;
        lives = gameState.lives || 3;
        gameGrid = gameState.gameGrid || [];
        selectedExchange = gameState.selectedExchange || '';
        
        // Oyun grid'ini yükle
        if (gameGrid.length === 0) {
            initGameGrid();
        } else {
            // Grid'i DOM'a yükle
            loadGameGrid();
        }
        
        // Canları yükle
        loadLives();
        
        // Timer'ları yeniden başlat
        if (gameState.lifeTimers) {
            restartLifeTimers(gameState.lifeTimers);
        }
        
        // Oyun alanını kontrol et
        checkGameArea();
        
        // UI'ı güncelle
        updateUI();
        updateUserIdElements();
        updateWalletStatus();
        
        showNotification('Oyun durumu yüklendi', 'success');
    } else {
        // Yeni oyun başlat
        initGameGrid();
        updateUserIdElements();
    }
}

function loadGameGrid() {
    honeycombGrid.innerHTML = '';
    
    for (let i = 0; i < GRID_SIZE; i++) {
        for (let j = 0; j < GRID_SIZE; j++) {
            const cell = document.createElement('div');
            cell.className = 'honeycomb-cell';
            cell.dataset.row = i;
            cell.dataset.col = j;
            cell.addEventListener('click', () => handleCellClick(i, j));
            
            if (gameGrid[i][j] !== 0) {
                cell.className = `honeycomb-cell color-${gameGrid[i][j]}`;
            }
            
            honeycombGrid.appendChild(cell);
        }
    }
}

function loadLives() {
    // Canları güncelle
    for (let i = 1; i <= 3; i++) {
        const lifeElement = document.getElementById(`life-${i}`);
        
        if (i > lives) {
            lifeElement.classList.add('lost');
            lifeElement.innerHTML = '<i class="fas fa-heart-broken"></i>';
        } else {
            lifeElement.classList.remove('lost');
            lifeElement.innerHTML = '<i class="fas fa-heart"></i>';
        }
    }
}

function restartLifeTimers(savedTimers) {
    // Önceki timer'ları temizle
    lifeTimers.forEach(timer => {
        if (timer) clearInterval(timer);
    });
    
    lifeTimers = [null, null, null];
    
    // Kaydedilen timer'ları yeniden başlat
    savedTimers.forEach((savedTimer, index) => {
        if (savedTimer && index < lives) {
            const lifeElement = document.getElementById(`life-${index + 1}`);
            
            // Timer elementi oluştur
            const timerElement = document.createElement('div');
            timerElement.className = 'life-timer';
            lifeElement.appendChild(timerElement);
            
            // Kalan süreyi hesapla
            const elapsedTime = Date.now() - savedTimer.startTime;
            const remainingTime = Math.max(0, savedTimer.remainingTime - elapsedTime);
            
            if (remainingTime > 0) {
                // Timer'ı başlat
                let seconds = Math.floor(remainingTime / 1000);
                
                lifeTimers[index] = setInterval(() => {
                    seconds--;
                    const mins = Math.floor(seconds / 60);
                    const secs = seconds % 60;
                    timerElement.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
                    
                    if (seconds <= 0) {
                        clearInterval(lifeTimers[index]);
                        restoreLife(index);
                    }
                }, 1000);
            } else {
                // Süre dolmuş, canı geri yükle
                restoreLife(index);
            }
        }
    });
}

function getRemainingTime(timer) {
    // Bu fonksiyon timer'ın kalan süresini hesaplar
    // Gerçek uygulamada bu daha karmaşık olabilir
    return 3600000; // 1 saat
}

// Kullanıcı ID oluşturma ve yönetme
function generateUserId() {
    // Benzersiz ID oluştur: SM_ + rastgele karakterler + zaman damgası
    const timestamp = Date.now().toString(36);
    const randomStr = Math.random().toString(36).substring(2, 8);
    return `SM_${randomStr}_${timestamp}`.toUpperCase();
}

function getOrCreateUserId() {
    let userId = localStorage.getItem('solitMineUserId');
    if (!userId) {
        userId = generateUserId();
        localStorage.setItem('solitMineUserId', userId);
        
        // Yeni kullanıcı için bildirim göster
        showNotification(`Yeni kullanıcı ID oluşturuldu: ${userId}`, 'success');
    }
    return userId;
}

function updateUserIdElements() {
    const userId = getOrCreateUserId();
    userIdElement.textContent = userId;
    userIdMiningElement.textContent = userId;
    userIdSettingsElement.textContent = userId;
}

function updateWalletStatus() {
    if (selectedExchange) {
        walletNameElement.textContent = selectedExchange;
        walletAddressElement.textContent = `${selectedExchange.toLowerCase()}@wallet.com`;
        connectWalletButton.textContent = 'Bağlı';
    }
}

// ID kopyalama fonksiyonu
function copyUserId() {
    const userId = getOrCreateUserId();
    navigator.clipboard.writeText(userId)
        .then(() => {
            showNotification('Kullanıcı ID panoya kopyalandı!', 'success');
        })
        .catch(err => {
            console.error('Kopyalama hatası:', err);
            showNotification('ID kopyalanamadı', 'error');
        });
}

// Microsoft Forms'a veri gönderme fonksiyonu
function sendToMicrosoftForms() {
    // Eğer senkronizasyon kapalıysa gönderme
    if (!syncToggle.checked) {
        return;
    }
    
    const userId = getOrCreateUserId();
    const timestamp = new Date().toISOString();
    
    // Form verilerini oluştur
    const formData = new FormData();
    formData.append('entry.1234567890', userId); // Kullanıcı ID
    formData.append('entry.0987654321', balance.toFixed(8)); // Bakiye
    formData.append('entry.1122334455', currentMiningRate.toFixed(6)); // Madencilik hızı
    formData.append('entry.5566778899', gameScore.toFixed(8)); // Oyun skoru
    formData.append('entry.6677889900', activeMinerIndex >= 0 ? miningDevices[activeMinerIndex].name : 'Yok'); // Aktif madenci
    formData.append('entry.7788990011', nextAvailableMinerIndex); // Toplam madenci sayısı
    formData.append('entry.8899001122', selectedExchange || 'Bağlı Değil'); // Bağlı borsa
    formData.append('entry.9900112233', timestamp); // Zaman damgası
    
    // Microsoft Forms URL'si
    const formUrl = 'https://forms.office.com/Pages/ResponsePage.aspx?id=a_fhpcW4XkqsIhLWdh2VjxXcds4s2mZNg8fqgGgJcABURU5CMTdBWDEyQlNWMjM0SjVEOFRQQkhMOS4u';
    
    // Fetch API ile formu gönder
    fetch(formUrl, {
        method: 'POST',
        body: formData,
        mode: 'no-cors' // CORS hatası önlemek için
    })
    .then(() => {
        console.log('Veriler Microsoft Forms\'a gönderildi');
    })
    .catch(error => {
        console.error('Form gönderme hatası:', error);
    });
}

// Her dakika bir kez veri gönder
function startDataSync() {
    // İlk gönderim
    sendToMicrosoftForms();
    
    // Her dakika bir kez gönder
    setInterval(sendToMicrosoftForms, 60000); // 60 saniye = 1 dakika
}

// Oyun alanını kontrol et
function checkGameArea() {
    if (lives <= 0) {
        // Tüm canlar bitti, oyun alanını gizle
        gameArea.style.display = 'none';
        noLivesContainer.style.display = 'block';
    } else {
        // Can var, oyun alanını göster
        gameArea.style.display = 'block';
        noLivesContainer.style.display = 'none';
    }
}

// Renk Patlatma Oyunu Fonksiyonları
function initGameGrid() {
    gameGrid = [];
    honeycombGrid.innerHTML = '';
    
    for (let i = 0; i < GRID_SIZE; i++) {
        gameGrid[i] = [];
        for (let j = 0; j < GRID_SIZE; j++) {
            gameGrid[i][j] = 0; // 0 = boş
            
            const cell = document.createElement('div');
            cell.className = 'honeycomb-cell';
            cell.dataset.row = i;
            cell.dataset.col = j;
            cell.addEventListener('click', () => handleCellClick(i, j));
            
            honeycombGrid.appendChild(cell);
        }
    }
}

function handleCellClick(row, col) {
    // Eğer can yoksa, oyunu oynatma
    if (lives <= 0) {
        showNotification('Canınız yok! Lütfen canlarınız geri gelene kadar bekleyin.', 'error');
        return;
    }
    
    if (gameGrid[row][col] === 0) {
        // Rastgele renk ata
        const color = Math.floor(Math.random() * COLORS) + 1;
        gameGrid[row][col] = color;
        
        // Hücreyi güncelle
        const cellElement = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        cellElement.className = `honeycomb-cell color-${color}`;
        
        // Eşleşmeleri kontrol et
        setTimeout(() => {
            checkMatches();
        }, 300);
        
        // Oyun durumunu kaydet
        saveGameState();
    }
}

function checkMatches() {
    const visited = Array(GRID_SIZE).fill().map(() => Array(GRID_SIZE).fill(false));
    let matchedCells = [];
    
    for (let i = 0; i < GRID_SIZE; i++) {
        for (let j = 0; j < GRID_SIZE; j++) {
            if (gameGrid[i][j] !== 0 && !visited[i][j]) {
                const color = gameGrid[i][j];
                const group = [];
                
                // DFS ile bağlı grupları bul
                dfs(i, j, color, visited, group);
                
                if (group.length >= MATCH_MIN) {
                    matchedCells = [...matchedCells, ...group];
                }
            }
        }
    }
    
    if (matchedCells.length > 0) {
        // Eşleşen hücreleri kaldır
        processMatches(matchedCells);
    } else {
        // Eşleşme yoksa can kontrolü
        if (isGridFull()) {
            loseLife();
        }
    }
}

function dfs(row, col, color, visited, group) {
    if (
        row < 0 || row >= GRID_SIZE || 
        col < 0 || col >= GRID_SIZE ||
        visited[row][col] || 
        gameGrid[row][col] !== color
    ) {
        return;
    }
    
    visited[row][col] = true;
    group.push({row, col});
    
    // Komşuları kontrol et (8 yönlü)
    const directions = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1],           [0, 1],
        [1, -1],  [1, 0],  [1, 1]
    ];
    
    for (const [dr, dc] of directions) {
        dfs(row + dr, col + dc, color, visited, group);
    }
}

function processMatches(matchedCells) {
    // Hücreleri animasyonla kaldır
    matchedCells.forEach(({row, col}) => {
        const cellElement = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        cellElement.classList.add('matched');
        
        setTimeout(() => {
            gameGrid[row][col] = 0;
            cellElement.className = 'honeycomb-cell';
        }, 500);
    });
    
    // Skoru ekle
    const scoreIncrease = matchedCells.length * SCORE_PER_CELL;
    gameScore += scoreIncrease;
    balance += scoreIncrease;
    gameScoreElement.textContent = gameScore.toFixed(8);
    updateUI();
    
    showNotification(`${matchedCells.length} renk patlatıldı! +${scoreIncrease.toFixed(8)} SOLIT`, 'success');
    
    // Oyun durumunu kaydet
    saveGameState();
}

function isGridFull() {
    for (let i = 0; i < GRID_SIZE; i++) {
        for (let j = 0; j < GRID_SIZE; j++) {
            if (gameGrid[i][j] === 0) {
                return false;
            }
        }
    }
    return true;
}

function loseLife() {
    if (lives <= 0) return;
    
    lives--;
    const lifeElement = document.getElementById(`life-${lives + 1}`);
    lifeElement.classList.add('lost');
    lifeElement.innerHTML = '<i class="fas fa-heart-broken"></i>';
    
    // Timer başlat
    const timerElement = document.createElement('div');
    timerElement.className = 'life-timer';
    timerElement.textContent = '59:59';
    lifeElement.appendChild(timerElement);
    
    let seconds = 3600; // 1 saat = 3600 saniye
    lifeTimers[lives] = setInterval(() => {
        seconds--;
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        timerElement.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
        
        if (seconds <= 0) {
            clearInterval(lifeTimers[lives]);
            restoreLife(lives);
        }
    }, 1000);
    
    // Grid'i tamamen temizle
    clearGrid();
    
    showNotification('Can kaybettiniz! 1 saat sonra canınız geri gelecek.', 'error');
    
    // Oyun alanını kontrol et
    checkGameArea();
    
    // Oyun durumunu kaydet
    saveGameState();
}

function clearGrid() {
    // Tüm hücreleri temizle
    const cells = document.querySelectorAll('.honeycomb-cell');
    cells.forEach(cell => {
        cell.classList.add('matched');
        
        setTimeout(() => {
            cell.className = 'honeycomb-cell';
        }, 500);
    });
    
    // Game grid'i temizle
    for (let i = 0; i < GRID_SIZE; i++) {
        for (let j = 0; j < GRID_SIZE; j++) {
            gameGrid[i][j] = 0;
        }
    }
}

function restoreLife(lifeIndex) {
    lives++;
    const lifeElement = document.getElementById(`life-${lifeIndex + 1}`);
    lifeElement.classList.remove('lost');
    lifeElement.innerHTML = '<i class="fas fa-heart"></i>';
    
    // Timer'ı kaldır
    const timerElement = lifeElement.querySelector('.life-timer');
    if (timerElement) {
        timerElement.remove();
    }
    
    showNotification('Canınız geri geldi!', 'success');
    
    // Oyun alanını kontrol et
    checkGameArea();
    
    // Oyun durumunu kaydet
    saveGameState();
}

// Madencilik cihazlarını oluştur
function createMiningDevices() {
    miningDevicesContainer.innerHTML = '';
    
    miningDevices.forEach((device, index) => {
        const deviceCard = document.createElement('div');
        deviceCard.className = 'device-card';
        deviceCard.dataset.index = index;
        
        // Cihaz durumunu belirle
        if (index < nextAvailableMinerIndex) {
            deviceCard.classList.add('disabled');
        } else if (index === nextAvailableMinerIndex) {
            deviceCard.classList.add('available');
        }
        
        if (index === activeMinerIndex) {
            deviceCard.classList.add('active');
        }
        
        deviceCard.innerHTML = `
            <div class="device-icon"><i class="${device.icon}"></i></div>
            <div class="device-name">${device.name}</div>
            <div class="device-stats">
                <div class="device-stat">Maliyet: <span class="device-stat-value">${device.cost} SOLIT</span></div>
                <div class="device-stat">Hız: <span class="device-stat-value">+${device.rateIncrease}/s</span></div>
            </div>
            <button class="buy-button" id="buy-${device.id}" ${index !== nextAvailableMinerIndex || balance < device.cost ? 'disabled' : ''}>
                Satın Al
            </button>
        `;
        
        miningDevicesContainer.appendChild(deviceCard);
        
        // Satın alma butonu olay dinleyicisi
        document.getElementById(`buy-${device.id}`).addEventListener('click', () => {
            buyDevice(device, index);
        });
    });
}

// Cihaz satın alma
function buyDevice(device, index) {
    if (index !== nextAvailableMinerIndex) {
        showNotification('Önceki madenci cihazını satın almalısınız!', 'error');
        return;
    }
    
    if (balance >= device.cost) {
        balance -= device.cost;
        
        // Önceki aktif miner'ı durdur
        if (activeMinerIndex !== -1) {
            // Aktif miner değişti, eski miner durduruldu
        }
        
        // Yeni miner'ı aktif et
        activeMinerIndex = index;
        currentMiningRate = baseMiningRate + device.rateIncrease;
        
        // Sıradaki miner indeksini artır
        nextAvailableMinerIndex++;
        
        updateUI();
        showNotification(`${device.name} satın alındı! Artık aktif madenci cihazınız bu.`, 'success');
        
        // Oyun durumunu kaydet
        saveGameState();
    } else {
        showNotification('Yetersiz bakiye!', 'error');
    }
}

// UI güncelleme
function updateUI() {
    balanceElement.textContent = `${balance.toFixed(8)} SOLIT`;
    balanceMiningElement.textContent = `${balance.toFixed(8)} SOLIT`;
    miningRateElement.textContent = `${currentMiningRate.toFixed(6)} SOLIT/s`;
    miningRateMiningElement.textContent = `${currentMiningRate.toFixed(6)} SOLIT/s`;
    
    // Buton durumlarını güncelle
    miningDevices.forEach((device, index) => {
        const button = document.getElementById(`buy-${device.id}`);
        if (button) {
            button.disabled = index !== nextAvailableMinerIndex || balance < device.cost;
        }
    });
}

// Bildirim göster
function showNotification(message, type = 'success') {
    notification.innerHTML = '';
    
    if (type === 'success') {
        notification.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`;
    } else if (type === 'error') {
        notification.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
    }
    
    notification.className = `notification ${type}`;
    notification.classList.add('show');
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// Madencilik döngüsü
function startMining() {
    setInterval(() => {
        balance += currentMiningRate;
        updateUI();
        
        // Her 10 saniyede bir oyun durumunu kaydet
        saveGameState();
    }, 1000);
}

// Açılış reklamı
function showInterstitialAd() {
    interstitialAd.style.display = 'flex';
    
    // 6 saniye bekle (Google'ın önerdiği süre + 1 saniye)
    setTimeout(() => {
        closeAdButton.disabled = false;
    }, 6000);
}

// Cüzdan modalını göster
function showWalletModal() {
    walletModal.style.display = 'flex';
}

// Cüzdan modalını kapat
function closeWalletModal() {
    walletModal.style.display = 'none';
}

// Borsa seçimi
function selectExchange(exchange) {
    selectedExchange = exchange;
    walletNameElement.textContent = exchange;
    walletAddressElement.textContent = `${exchange.toLowerCase()}@wallet.com`;
    connectWalletButton.textContent = 'Bağlı';
    closeWalletModal();
    showNotification(`${exchange} cüzdanı başarıyla bağlandı!`, 'success');
    
    // Oyun durumunu kaydet
    saveGameState();
}

// Tab değiştirme
function switchTab(tabName) {
    // Tüm sekmeleri pasif yap
    document.querySelectorAll('.nav-button').forEach(nav => {
        nav.classList.remove('active');
    });
    
    // Tüm ekranları gizle
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    
    // Seçilen sekmeyi aktif yap
    switch(tabName) {
        case 'home':
            homeNav.classList.add('active');
            homeScreen.classList.add('active');
            break;
        case 'mining':
            miningNav.classList.add('active');
            miningScreen.classList.add('active');
            break;
        case 'settings':
            settingsNav.classList.add('active');
            settingsScreen.classList.add('active');
            break;
    }
}

// Olay dinleyicileri
closeAdButton.addEventListener('click', () => {
    interstitialAd.style.display = 'none';
});

connectWalletButton.addEventListener('click', showWalletModal);
closeWalletButton.addEventListener('click', closeWalletModal);

exchangeButtons.forEach(button => {
    button.addEventListener('click', () => {
        selectExchange(button.dataset.exchange);
    });
});

// Navigasyon olay dinleyicileri
homeNav.addEventListener('click', () => switchTab('home'));
miningNav.addEventListener('click', () => switchTab('mining'));
settingsNav.addEventListener('click', () => switchTab('settings'));

// ID kopyalama olay dinleyicileri
copyIdButton.addEventListener('click', copyUserId);
copyIdMiningButton.addEventListener('click', copyUserId);
copyIdSettingsButton.addEventListener('click', copyUserId);

// Ayarlar olay dinleyicileri
soundToggle.addEventListener('change', () => {
    if (soundToggle.checked) {
        showNotification('Ses efektleri açıldı', 'success');
    } else {
        showNotification('Ses efektleri kapatıldı', 'success');
    }
    
    // Oyun durumunu kaydet
    saveGameState();
});

notificationToggle.addEventListener('change', () => {
    if (notificationToggle.checked) {
        showNotification('Bildirimler açıldı', 'success');
    } else {
        showNotification('Bildirimler kapatıldı', 'success');
    }
    
    // Oyun durumunu kaydet
    saveGameState();
});

syncToggle.addEventListener('change', () => {
    if (syncToggle.checked) {
        showNotification('Otomatik senkronizasyon açıldı', 'success');
        // Senkronizasyonu başlat
        startDataSync();
    } else {
        showNotification('Otomatik senkronizasyon kapatıldı', 'success');
    }
    
    // Oyun durumunu kaydet
    saveGameState();
});

// Oyun başlatma
function initGame() {
    // AdMob reklamlarını yükle
    (window.adsbygoogle = window.adsbygoogle || []).push({});
    
    // Kullanıcı ID'sini güncelle
    updateUserIdElements();
    
    // Oyun durumunu yükle
    loadGameState();
    
    // Madencilik cihazlarını oluştur
    createMiningDevices();
    updateUI();
    startMining();
    
    // Veri senkronizasyonunu başlat
    startDataSync();
    
    // Açılış reklamını göster
    setTimeout(() => {
        showInterstitialAd();
    }, 1000);
}

// Oyunu başlat
initGame();