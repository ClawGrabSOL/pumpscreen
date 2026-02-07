// Token data - starts empty
let tokens = [];

// Wallet state
let walletState = {
    connected: false,
    address: null,
    chain: null,
    provider: null
};

// Supported wallets
const wallets = [
    {
        id: 'phantom',
        name: 'Phantom',
        description: 'Solana & Ethereum wallet',
        icon: 'https://phantom.app/img/phantom-logo.svg',
        chains: ['solana', 'ethereum'],
        detect: () => window.phantom?.solana?.isPhantom || window.solana?.isPhantom
    },
    {
        id: 'metamask',
        name: 'MetaMask',
        description: 'Ethereum & EVM chains',
        icon: 'https://upload.wikimedia.org/wikipedia/commons/3/36/MetaMask_Fox.svg',
        chains: ['ethereum', 'base', 'bsc'],
        detect: () => window.ethereum?.isMetaMask
    },
    {
        id: 'coinbase',
        name: 'Coinbase Wallet',
        description: 'Multi-chain wallet',
        icon: 'https://altcoinsbox.com/wp-content/uploads/2022/12/coinbase-logo.png',
        chains: ['ethereum', 'base', 'solana'],
        detect: () => window.ethereum?.isCoinbaseWallet
    },
    {
        id: 'solflare',
        name: 'Solflare',
        description: 'Solana wallet',
        icon: 'https://solflare.com/assets/logo.svg',
        chains: ['solana'],
        detect: () => window.solflare?.isSolflare
    }
];

// Format helpers
function formatPrice(price) {
    if (price < 0.00001) return `$${price.toExponential(2)}`;
    if (price < 0.01) return `$${price.toFixed(6)}`;
    if (price < 1) return `$${price.toFixed(4)}`;
    return `$${price.toFixed(2)}`;
}

function formatNumber(num) {
    if (num >= 1000000000) return `$${(num / 1000000000).toFixed(2)}B`;
    if (num >= 1000000) return `$${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `$${(num / 1000).toFixed(1)}K`;
    return `$${num.toFixed(0)}`;
}

function formatChange(change) {
    const sign = change >= 0 ? '+' : '';
    return `${sign}${change.toFixed(2)}%`;
}

function getChangeClass(change) {
    return change >= 0 ? 'change-positive' : 'change-negative';
}

function getBadgeHtml(badge) {
    if (!badge) return '';
    const classes = {
        'hot': 'badge-hot',
        'new': 'badge-new',
        'trending': 'badge-trending'
    };
    const labels = {
        'hot': '🔥 HOT',
        'new': '✨ NEW',
        'trending': '📈 TREND'
    };
    return `<span class="token-badge ${classes[badge]}">${labels[badge]}</span>`;
}

function getChainTag(chain) {
    const chainNames = {
        'solana': 'SOL',
        'ethereum': 'ETH',
        'base': 'BASE',
        'bsc': 'BSC'
    };
    return chainNames[chain] || chain.toUpperCase();
}

function shortenAddress(address) {
    if (!address) return '';
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

// Render tokens or empty state
function renderTokens(tokenList) {
    const tbody = document.getElementById('token-tbody');
    tbody.innerHTML = '';
    
    if (tokenList.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="14">
                    <div class="empty-state">
                        <div class="empty-icon">📊</div>
                        <h3>No tokens yet</h3>
                        <p>Tokens will appear here once they're listed. Connect your wallet to start trading when they go live.</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tokenList.forEach(token => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="col-rank">
                <span class="rank-number ${token.rank <= 3 ? 'top-3' : ''}">${token.rank}</span>
            </td>
            <td class="col-token">
                <div class="token-cell">
                    <img src="${token.img}" alt="${token.symbol}" class="token-img">
                    <div class="token-info">
                        <span class="token-name">
                            ${token.name}
                            ${getBadgeHtml(token.badge)}
                        </span>
                        <span class="token-symbol">
                            ${token.symbol}
                            <span class="chain-tag">${getChainTag(token.chain)}</span>
                        </span>
                    </div>
                </div>
            </td>
            <td class="value-cell">${formatPrice(token.price)}</td>
            <td>${token.age}</td>
            <td class="value-cell">${token.txns.toLocaleString()}</td>
            <td class="value-cell">${formatNumber(token.volume)}</td>
            <td class="value-cell">${token.makers.toLocaleString()}</td>
            <td class="col-change ${getChangeClass(token.change5m)}">${formatChange(token.change5m)}</td>
            <td class="col-change ${getChangeClass(token.change1h)}">${formatChange(token.change1h)}</td>
            <td class="col-change ${getChangeClass(token.change6h)}">${formatChange(token.change6h)}</td>
            <td class="col-change ${getChangeClass(token.change24h)}">${formatChange(token.change24h)}</td>
            <td class="value-cell">${formatNumber(token.liquidity)}</td>
            <td class="value-cell">${formatNumber(token.mcap)}</td>
            <td class="col-action">
                <button class="buy-btn" onclick="openBuyModal('${token.symbol}', '${token.name}', '${token.img}', ${token.price})">Buy</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Filter tokens
let currentChain = 'all';
let currentTime = '6h';

function filterTokens() {
    let filtered = [...tokens];
    
    if (currentChain !== 'all') {
        filtered = filtered.filter(t => t.chain === currentChain);
    }
    
    filtered.forEach((t, i) => t.rank = i + 1);
    renderTokens(filtered);
}

// Chain filter buttons
document.querySelectorAll('.chain-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.chain-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentChain = btn.dataset.chain;
        filterTokens();
    });
});

// Time filter buttons
document.querySelectorAll('.time-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentTime = btn.dataset.time;
    });
});

// Search functionality
const searchInput = document.querySelector('.search-input');
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        let filtered = tokens.filter(t => 
            t.name.toLowerCase().includes(query) || 
            t.symbol.toLowerCase().includes(query)
        );
        
        if (currentChain !== 'all') {
            filtered = filtered.filter(t => t.chain === currentChain);
        }
        
        filtered.forEach((t, i) => t.rank = i + 1);
        renderTokens(filtered);
    });
}

// ==================== WALLET CONNECTION ====================

function renderWalletOptions() {
    const container = document.getElementById('wallet-options');
    container.innerHTML = '';
    
    wallets.forEach(wallet => {
        const detected = wallet.detect();
        const div = document.createElement('div');
        div.className = `wallet-option${detected ? ' detected' : ''}`;
        div.innerHTML = `
            <img src="${wallet.icon}" alt="${wallet.name}" onerror="this.src='https://api.dicebear.com/7.x/shapes/svg?seed=${wallet.id}'">
            <div class="wallet-option-info">
                <h4>${wallet.name}</h4>
                <p>${wallet.description}</p>
            </div>
        `;
        div.addEventListener('click', () => connectWallet(wallet));
        container.appendChild(div);
    });
}

async function connectWallet(wallet) {
    try {
        let address = null;
        
        if (wallet.id === 'phantom') {
            // Phantom wallet
            const provider = window.phantom?.solana || window.solana;
            if (!provider?.isPhantom) {
                window.open('https://phantom.app/', '_blank');
                return;
            }
            const resp = await provider.connect();
            address = resp.publicKey.toString();
            walletState.provider = provider;
            walletState.chain = 'solana';
            
            // Listen for disconnect
            provider.on('disconnect', () => {
                disconnectWallet();
            });
        } 
        else if (wallet.id === 'metamask' || wallet.id === 'coinbase') {
            // EVM wallets (MetaMask, Coinbase)
            const provider = window.ethereum;
            if (!provider) {
                window.open(wallet.id === 'metamask' ? 'https://metamask.io/' : 'https://www.coinbase.com/wallet', '_blank');
                return;
            }
            const accounts = await provider.request({ method: 'eth_requestAccounts' });
            address = accounts[0];
            walletState.provider = provider;
            walletState.chain = 'ethereum';
            
            // Listen for account changes
            provider.on('accountsChanged', (accounts) => {
                if (accounts.length === 0) {
                    disconnectWallet();
                } else {
                    walletState.address = accounts[0];
                    updateWalletButton();
                }
            });
        }
        else if (wallet.id === 'solflare') {
            // Solflare
            const provider = window.solflare;
            if (!provider?.isSolflare) {
                window.open('https://solflare.com/', '_blank');
                return;
            }
            await provider.connect();
            address = provider.publicKey.toString();
            walletState.provider = provider;
            walletState.chain = 'solana';
        }
        
        if (address) {
            walletState.connected = true;
            walletState.address = address;
            updateWalletButton();
            closeWalletModal();
            console.log('Wallet connected:', address);
        }
    } catch (err) {
        console.error('Wallet connection error:', err);
        if (err.code === 4001) {
            // User rejected
            console.log('User rejected connection');
        }
    }
}

function disconnectWallet() {
    walletState.connected = false;
    walletState.address = null;
    walletState.chain = null;
    walletState.provider = null;
    updateWalletButton();
}

function updateWalletButton() {
    const btn = document.getElementById('connect-wallet-btn');
    if (walletState.connected) {
        btn.classList.add('connected');
        btn.innerHTML = `
            <span class="wallet-address">
                <span class="wallet-dot"></span>
                ${shortenAddress(walletState.address)}
            </span>
        `;
        btn.onclick = () => {
            if (confirm('Disconnect wallet?')) {
                disconnectWallet();
            }
        };
    } else {
        btn.classList.remove('connected');
        btn.innerHTML = '<span class="wallet-text">Connect Wallet</span>';
        btn.onclick = openWalletModal;
    }
}

function openWalletModal() {
    renderWalletOptions();
    document.getElementById('wallet-modal').classList.add('active');
}

function closeWalletModal() {
    document.getElementById('wallet-modal').classList.remove('active');
}

// ==================== BUY MODAL ====================

function openBuyModal(symbol, name, img, price) {
    if (!walletState.connected) {
        openWalletModal();
        return;
    }
    
    const modal = document.getElementById('buy-modal');
    document.getElementById('modal-token-name').textContent = name;
    document.getElementById('modal-token-symbol').textContent = symbol;
    document.getElementById('modal-token-img').src = img;
    document.getElementById('receive-token').textContent = symbol;
    document.getElementById('swap-rate').textContent = `1 SOL = ${Math.floor(1 / price).toLocaleString()} ${symbol}`;
    modal.classList.add('active');
    
    document.getElementById('pay-amount').value = '';
    document.getElementById('receive-amount').value = '';
}

function closeModal() {
    document.getElementById('buy-modal').classList.remove('active');
}

// Close modals on overlay click
document.getElementById('buy-modal').addEventListener('click', (e) => {
    if (e.target.id === 'buy-modal') closeModal();
});

document.getElementById('wallet-modal').addEventListener('click', (e) => {
    if (e.target.id === 'wallet-modal') closeWalletModal();
});

// Calculate receive amount
const payAmountInput = document.getElementById('pay-amount');
if (payAmountInput) {
    payAmountInput.addEventListener('input', (e) => {
        const payAmount = parseFloat(e.target.value) || 0;
        const symbol = document.getElementById('modal-token-symbol').textContent;
        const token = tokens.find(t => t.symbol === symbol);
        if (token && payAmount > 0) {
            const solPrice = 150;
            const receiveAmount = (payAmount * solPrice) / token.price;
            document.getElementById('receive-amount').value = receiveAmount.toLocaleString(undefined, {
                maximumFractionDigits: 0
            });
        } else {
            document.getElementById('receive-amount').value = '';
        }
    });
}

// Swap button
document.querySelector('.swap-btn')?.addEventListener('click', () => {
    if (!walletState.connected) {
        closeModal();
        openWalletModal();
        return;
    }
    alert('Swap functionality coming soon!');
});

// ==================== NAVIGATION ====================

function switchPage(page) {
    // Update nav links
    document.querySelectorAll('.nav-link').forEach(l => {
        l.classList.remove('active');
        if (l.dataset.page === page) l.classList.add('active');
    });
    
    // Show/hide pages
    const trendingPage = document.getElementById('trending-page');
    const aboutPage = document.getElementById('about-page');
    
    if (page === 'about') {
        trendingPage.style.display = 'none';
        aboutPage.style.display = 'block';
    } else {
        trendingPage.style.display = 'block';
        aboutPage.style.display = 'none';
    }
}

document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const page = link.dataset.page;
        switchPage(page);
    });
});

// ==================== INITIALIZATION ====================

// Set up wallet button
document.getElementById('connect-wallet-btn').onclick = openWalletModal;

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
        closeWalletModal();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInput?.focus();
    }
});

// Initial render - empty state
renderTokens(tokens);

console.log('🚀 Pump Screener loaded!');
