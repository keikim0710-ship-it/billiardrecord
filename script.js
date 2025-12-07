const friends = ['학', '민', '수', '구'];
const selectedRanks = { 1: null, 2: null, 3: null, 4: null };
let currentTab = 'wins';
let currentMonth = 'all';

const prizeAmounts = {
    1: 10000,
    2: 5000,
    3: -5000,
    4: -15000
};

function formatCurrency(amount) {
    const sign = amount >= 0 ? '+' : '';
    return `${sign}${amount.toLocaleString()}원`;
}

function createBallButtons() {
    const containers = document.querySelectorAll('.ball-container');
    containers.forEach(container => {
        const rank = parseInt(container.dataset.rank);
        container.innerHTML = '';
        friends.forEach(friend => {
            const ballBtn = document.createElement('div');
            ballBtn.className = 'ball-btn';
            ballBtn.textContent = friend;
            ballBtn.dataset.friend = friend;
            ballBtn.addEventListener('click', () => selectRank(rank, friend));
            container.appendChild(ballBtn);
        });
    });
}

function selectRank(rank, friend) {
    Object.keys(selectedRanks).forEach(r => {
        if (selectedRanks[r] === friend && parseInt(r) !== rank) {
            selectedRanks[r] = null;
            updateDisplay(parseInt(r));
        }
    });

    if (selectedRanks[rank] === friend) {
        selectedRanks[rank] = null;
    } else {
        selectedRanks[rank] = friend;
    }

    updateDisplay(rank);
    updateBallButtons();
    checkFormValid();
}

function updateDisplay(rank) {
    const display = document.getElementById(`display${rank}`);
    const selected = selectedRanks[rank];
    if (selected) {
        const prize = prizeAmounts[rank];
        display.innerHTML = `
            <span>${selected}</span>
            <span class="prize-info ${prize >= 0 ? 'prize-positive' : 'prize-negative'}">
                ${formatCurrency(prize)}
            </span>
        `;
        display.classList.remove('empty');
    } else {
        display.textContent = '선택하세요';
        display.classList.add('empty');
    }
}

function updateBallButtons() {
    const containers = document.querySelectorAll('.ball-container');
    containers.forEach(container => {
        const rank = parseInt(container.dataset.rank);
        const buttons = container.querySelectorAll('.ball-btn');
        buttons.forEach(btn => {
            const friend = btn.dataset.friend;
            btn.classList.remove('selected', 'disabled');
            
            if (selectedRanks[rank] === friend) {
                btn.classList.add('selected');
            }
            
            if (selectedRanks[rank] !== friend) {
                Object.keys(selectedRanks).forEach(r => {
                    if (parseInt(r) !== rank && selectedRanks[r] === friend) {
                        btn.classList.add('disabled');
                    }
                });
            }
        });
    });
}

function checkFormValid() {
    const allSelected = Object.values(selectedRanks).every(rank => rank !== null);
    document.getElementById('submitBtn').disabled = !allSelected;
}

function loadGames() {
    const games = localStorage.getItem('billiardGames');
    return games ? JSON.parse(games) : [];
}

function saveGames(games) {
    localStorage.setItem('billiardGames', JSON.stringify(games));
}

function getDateFromGame(game) {
    if (game.timestamp) {
        return new Date(game.timestamp);
    }
    if (game.year && game.month) {
        return new Date(game.year, game.month - 1, game.day || 1);
    }
    try {
        const parts = game.date.split('.');
        if (parts.length >= 3) {
            const year = parseInt(parts[0].trim());
            const month = parseInt(parts[1].trim()) - 1;
            const day = parseInt(parts[2].trim());
            return new Date(year, month, day);
        }
        const date = new Date(game.date);
        if (!isNaN(date.getTime())) {
            return date;
        }
    } catch (e) {
        console.error('날짜 파싱 오류:', e);
    }
    return null;
}

function getMonthFromGame(game) {
    const date = getDateFromGame(game);
    if (!date) return null;
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    return `${year}-${month}`;
}

function filterGamesByMonth(games, monthFilter) {
    if (monthFilter === 'all') {
        return games;
    }
    return games.filter(game => {
        const gameMonth = getMonthFromGame(game);
        return gameMonth === monthFilter;
    });
}

function getAvailableMonths() {
    const games = loadGames();
    const months = new Set();
    games.forEach(game => {
        const month = getMonthFromGame(game);
        if (month) {
            months.add(month);
        }
    });
    return Array.from(months).sort().reverse();
}

function updateMonthSelect() {
    const monthSelect = document.getElementById('monthSelect');
    const currentValue = monthSelect.value;
    
    while (monthSelect.children.length > 1) {
        monthSelect.removeChild(monthSelect.lastChild);
    }

    const months = getAvailableMonths();
    months.forEach(month => {
        const [year, monthNum] = month.split('-');
        const option = document.createElement('option');
        option.value = month;
        option.textContent = `${year}년 ${parseInt(monthNum)}월`;
        monthSelect.appendChild(option);
    });

    if (currentValue && Array.from(monthSelect.options).some(opt => opt.value === currentValue)) {
        monthSelect.value = currentValue;
    } else {
        monthSelect.value = 'all';
    }
    currentMonth = monthSelect.value;
}

function calculateWeeklyPrize() {
    const allGames = loadGames();
    const weeklyPrize = {
        '학': 0, '민': 0, '수': 0, '구': 0
    };

    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    allGames.forEach(game => {
        const gameDate = getDateFromGame(game);
        if (!gameDate || gameDate < oneWeekAgo) return;
        
        if (weeklyPrize[game.rank1] !== undefined) {
            weeklyPrize[game.rank1] += prizeAmounts[1];
        }
        if (weeklyPrize[game.rank2] !== undefined) {
            weeklyPrize[game.rank2] += prizeAmounts[2];
        }
        if (weeklyPrize[game.rank3] !== undefined) {
            weeklyPrize[game.rank3] += prizeAmounts[3];
        }
        if (weeklyPrize[game.rank4] !== undefined) {
            weeklyPrize[game.rank4] += prizeAmounts[4];
        }
    });

    return weeklyPrize;
}

function calculateMonthlyPrize() {
    const allGames = loadGames();
    const monthlyPrize = {
        '학': 0, '민': 0, '수': 0, '구': 0
    };

    const games = filterGamesByMonth(allGames, currentMonth);
    games.forEach(game => {
        if (monthlyPrize[game.rank1] !== undefined) {
            monthlyPrize[game.rank1] += prizeAmounts[1];
        }
        if (monthlyPrize[game.rank2] !== undefined) {
            monthlyPrize[game.rank2] += prizeAmounts[2];
        }
        if (monthlyPrize[game.rank3] !== undefined) {
            monthlyPrize[game.rank3] += prizeAmounts[3];
        }
        if (monthlyPrize[game.rank4] !== undefined) {
            monthlyPrize[game.rank4] += prizeAmounts[4];
        }
    });

    return monthlyPrize;
}

function calculateStats() {
    const allGames = loadGames();
    const games = filterGamesByMonth(allGames, currentMonth);
    const stats = {
        '학': { wins: 0, second: 0, third: 0, fourth: 0, total: 0, prize: 0 },
        '민': { wins: 0, second: 0, third: 0, fourth: 0, total: 0, prize: 0 },
        '수': { wins: 0, second: 0, third: 0, fourth: 0, total: 0, prize: 0 },
        '구': { wins: 0, second: 0, third: 0, fourth: 0, total: 0, prize: 0 }
    };

    games.forEach(game => {
        if (stats[game.rank1]) {
            stats[game.rank1].wins++;
            stats[game.rank1].total++;
            stats[game.rank1].prize += prizeAmounts[1];
        }
        if (stats[game.rank2]) {
            stats[game.rank2].second++;
            stats[game.rank2].total++;
            stats[game.rank2].prize += prizeAmounts[2];
        }
        if (stats[game.rank3]) {
            stats[game.rank3].third++;
            stats[game.rank3].total++;
            stats[game.rank3].prize += prizeAmounts[3];
        }
        if (stats[game.rank4]) {
            stats[game.rank4].fourth++;
            stats[game.rank4].total++;
            stats[game.rank4].prize += prizeAmounts[4];
        }
    });

    return stats;
}

function displayBarChart(tabType) {
    const stats = calculateStats();
    const weeklyPrize = calculateWeeklyPrize();
    const monthlyPrize = calculateMonthlyPrize();
    const barChart = document.getElementById('barChart');
    barChart.innerHTML = '';

    let maxValue = 0;
    friends.forEach(friend => {
        const value = stats[friend][tabType];
        const absValue = Math.abs(value);
        if (absValue > maxValue) maxValue = absValue;
    });

    const sortedFriends = [...friends].sort((a, b) => {
        return stats[b][tabType] - stats[a][tabType];
    });

    sortedFriends.forEach(friend => {
        const value = stats[friend][tabType];
        const absValue = Math.abs(value);
        const percentage = maxValue > 0 ? (absValue / maxValue) * 100 : 0;
        const isPositive = value >= 0;

        const barItem = document.createElement('div');
        barItem.className = 'bar-item';
        
        const displayValue = tabType === 'prize' ? formatCurrency(value) : value;
        
        const weekly = weeklyPrize[friend] || 0;
        const monthly = monthlyPrize[friend] || 0;
        const weeklyText = weekly !== 0 ? `주간: ${formatCurrency(weekly)}` : '주간: 0원';
        const monthlyText = monthly !== 0 ? `월간: ${formatCurrency(monthly)}` : '월간: 0원';
        const prizeInfo = tabType === 'prize'
            ? `<div class="bar-label-prize ${weekly >= 0 ? 'positive' : 'negative'}">${weeklyText}</div><div class="bar-label-prize ${monthly >= 0 ? 'positive' : 'negative'}">${monthlyText}</div>`
            : '';
        
        barItem.innerHTML = `
            <div class="bar-label">
                <div class="bar-label-name">${friend}</div>
                ${prizeInfo}
            </div>
            <div class="bar-wrapper">
                <div class="bar-fill ${isPositive ? 'positive' : 'negative'}" style="width: ${percentage}%">
                    ${absValue > 0 ? (tabType === 'prize' ? formatCurrency(value) : value) : ''}
                </div>
            </div>
            <div class="bar-value ${isPositive ? 'positive' : 'negative'}">${displayValue}</div>
        `;
        barChart.appendChild(barItem);
    });
}

function calculateCumulativePrize(games, upToGameId) {
    const cumulativePrize = {
        '학': 0, '민': 0, '수': 0, '구': 0
    };

    const sortedGames = [...games].sort((a, b) => a.id - b.id);

    sortedGames.forEach(game => {
        if (game.id <= upToGameId) {
            if (cumulativePrize[game.rank1] !== undefined) {
                cumulativePrize[game.rank1] += prizeAmounts[1];
            }
            if (cumulativePrize[game.rank2] !== undefined) {
                cumulativePrize[game.rank2] += prizeAmounts[2];
            }
            if (cumulativePrize[game.rank3] !== undefined) {
                cumulativePrize[game.rank3] += prizeAmounts[3];
            }
            if (cumulativePrize[game.rank4] !== undefined) {
                cumulativePrize[game.rank4] += prizeAmounts[4];
            }
        }
    });

    return cumulativePrize;
}

function displayGames() {
    const games = loadGames();
    const gamesList = document.getElementById('gamesList');

    if (games.length === 0) {
        gamesList.innerHTML = '<div class="empty-state">아직 기록된 게임이 없습니다</div>';
        return;
    }

    gamesList.innerHTML = '';
    const allGames = [...games];
    const reversedGames = [...games].reverse();
    
    reversedGames.forEach((game, index) => {
        const prize1 = formatCurrency(prizeAmounts[1]);
        const prize2 = formatCurrency(prizeAmounts[2]);
        const prize3 = formatCurrency(prizeAmounts[3]);
        const prize4 = formatCurrency(prizeAmounts[4]);
        
        const cumulativePrize = calculateCumulativePrize(allGames, game.id);
        const total1 = formatCurrency(cumulativePrize[game.rank1]);
        const total2 = formatCurrency(cumulativePrize[game.rank2]);
        const total3 = formatCurrency(cumulativePrize[game.rank3]);
        const total4 = formatCurrency(cumulativePrize[game.rank4]);
        
        const isPositive1 = cumulativePrize[game.rank1] >= 0;
        const isPositive2 = cumulativePrize[game.rank2] >= 0;
        const isPositive3 = cumulativePrize[game.rank3] >= 0;
        const isPositive4 = cumulativePrize[game.rank4] >= 0;
        
        const gameCard = document.createElement('div');
        gameCard.className = 'game-card';
        gameCard.innerHTML = `
            <div class="game-header">
                <div>
                    <strong>게임 #${reversedGames.length - index}</strong>
                    <span class="game-date">${game.date}</span>
                </div>
                <button class="delete-btn" onclick="deleteGame(${game.id})">삭제</button>
            </div>
            <div class="ranking">
                <div class="rank-item">
                    <div class="rank-item-info">
                        <div class="rank-number">1</div>
                        <span>${game.rank1}</span>
                    </div>
                    <span class="rank-prize positive">
                        <span class="rank-prize-current">${prize1}</span>
                        <span class="rank-prize-total ${isPositive1 ? 'positive' : 'negative'}">누적: ${total1}</span>
                    </span>
                </div>
                <div class="rank-item">
                    <div class="rank-item-info">
                        <div class="rank-number">2</div>
                        <span>${game.rank2}</span>
                    </div>
                    <span class="rank-prize positive">
                        <span class="rank-prize-current">${prize2}</span>
                        <span class="rank-prize-total ${isPositive2 ? 'positive' : 'negative'}">누적: ${total2}</span>
                    </span>
                </div>
                <div class="rank-item">
                    <div class="rank-item-info">
                        <div class="rank-number">3</div>
                        <span>${game.rank3}</span>
                    </div>
                    <span class="rank-prize negative">
                        <span class="rank-prize-current">${prize3}</span>
                        <span class="rank-prize-total ${isPositive3 ? 'positive' : 'negative'}">누적: ${total3}</span>
                    </span>
                </div>
                <div class="rank-item">
                    <div class="rank-item-info">
                        <div class="rank-number">4</div>
                        <span>${game.rank4}</span>
                    </div>
                    <span class="rank-prize negative">
                        <span class="rank-prize-current">${prize4}</span>
                        <span class="rank-prize-total ${isPositive4 ? 'positive' : 'negative'}">누적: ${total4}</span>
                    </span>
                </div>
            </div>
        `;
        gamesList.appendChild(gameCard);
    });
}

function deleteGame(gameId) {
    if (confirm('이 게임 기록을 삭제하시겠습니까?')) {
        const games = loadGames();
        const filteredGames = games.filter(game => game.id !== gameId);
        saveGames(filteredGames);
        displayGames();
        updateMonthSelect();
        displayBarChart(currentTab);
    }
}

document.getElementById('gameForm').addEventListener('submit', function(e) {
    e.preventDefault();

    const rank1 = selectedRanks[1];
    const rank2 = selectedRanks[2];
    const rank3 = selectedRanks[3];
    const rank4 = selectedRanks[4];

    const games = loadGames();
    const now = new Date();
    const newGame = {
        id: Date.now(),
        date: now.toLocaleString('ko-KR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        }),
        timestamp: now.getTime(),
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        rank1: rank1,
        rank2: rank2,
        rank3: rank3,
        rank4: rank4
    };

    games.push(newGame);
    saveGames(games);

    selectedRanks[1] = null;
    selectedRanks[2] = null;
    selectedRanks[3] = null;
    selectedRanks[4] = null;
    
    for (let i = 1; i <= 4; i++) {
        updateDisplay(i);
    }
    updateBallButtons();
    checkFormValid();

    displayGames();
    updateMonthSelect();
    displayBarChart(currentTab);

    alert('게임 결과가 저장되었습니다!');
});

document.getElementById('monthSelect').addEventListener('change', function() {
    currentMonth = this.value;
    displayBarChart(currentTab);
});

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentTab = btn.dataset.tab;
        displayBarChart(currentTab);
    });
});

createBallButtons();
displayGames();
updateMonthSelect();
displayBarChart(currentTab);

