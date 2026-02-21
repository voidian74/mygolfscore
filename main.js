import { ref, onValue, query, orderByChild } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-database.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js";
import { auth, database } from './firebase-config.js'; // Import shared config

// --- DOM Elements ---
let recentScoreCardContainer, scoreListBody, userAuthControls, addScoreBtn;

// --- Main Initialization on DOMContentLoaded ---
document.addEventListener('DOMContentLoaded', () => {
    userAuthControls = document.getElementById('user-auth-controls');
    recentScoreCardContainer = document.getElementById('recent-score-card-container');
    scoreListBody = document.getElementById('score-list-body');
    addScoreBtn = document.querySelector('.add-score-btn');

    onAuthStateChanged(auth, (user) => {
        if (user) {
            // User is logged in. Setup the UI with user data.
            setupUIForLoggedInUser(user);
            if (recentScoreCardContainer || scoreListBody) {
                loadUserScores(user.uid);
            }
        } else {
            // User is logged out. Setup a clean UI.
            // We will NO LONGER redirect the user. We simply show a logged-out state.
            setupUIForLoggedOutUser();
        }
    });
});


// --- UI Setup Functions ---
function setupUIForLoggedInUser(user) {
    if (!userAuthControls || !addScoreBtn) return;
    const displayName = user.displayName || user.email;
    
    userAuthControls.innerHTML = `
        <div class="user-info">
            <span class="user-name">${displayName}님</span>
            <button id="logout-btn" class="button-primary">로그아웃</button>
        </div>
    `;
    if(addScoreBtn) addScoreBtn.style.display = 'inline-block';

    // Ensure logout button has an event listener
    const logoutBtn = document.getElementById('logout-btn');
    if(logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                await signOut(auth);
                // On successful logout, onAuthStateChanged will trigger and handle the UI update.
                window.location.href = 'auth.html'; // Go to login page after logout.
            } catch (error) {
                console.error("Logout Error: ", error);
            }
        });
    }
}

function setupUIForLoggedOutUser() {
    if (!userAuthControls || !addScoreBtn) return;
    userAuthControls.innerHTML = '<a href="auth.html" class="auth-link button-primary">로그인</a>';
    if(addScoreBtn) addScoreBtn.style.display = 'none';
    if(recentScoreCardContainer) recentScoreCardContainer.innerHTML = '<p>로그인하여 스코어를 확인하세요.</p>';
    if(scoreListBody) scoreListBody.innerHTML = '<tr><td colspan="4">로그인하여 스코어를 확인하세요.</td></tr>';
}

// --- Data Loading and Rendering (functions remain the same) ---
function loadUserScores(userId) {
    const userScoresRef = ref(database, `scores/${userId}`);
    const scoresQuery = query(userScoresRef, orderByChild('date'));

    onValue(scoresQuery, (snapshot) => {
        if (!recentScoreCardContainer && !scoreListBody) return;

        if (snapshot.exists()) {
            const scoresData = snapshot.val();
            const scoresArray = Object.keys(scoresData).map(key => ({
                id: key,
                ...scoresData[key]
            }));

            scoresArray.sort((a, b) => {
                 const dateA = new Date(`${a.date}T${a.time || '00:00'}`);
                 const dateB = new Date(`${b.date}T${b.time || '00:00'}`);
                 return dateB - dateA; 
            });

            if (scoresArray.length > 0) {
                if(recentScoreCardContainer) {
                    createRecentScoreCard(scoresArray[0], userId);
                }
                if(scoreListBody) {
                    renderAllScores(scoresArray, userId); 
                }
            } else {
                if(recentScoreCardContainer) recentScoreCardContainer.innerHTML = '<p>아직 등록된 스코어가 없습니다. 새 스코어를 입력해주세요.</p>';
                if(scoreListBody) renderAllScores([], userId);
            }

        } else {
            if(recentScoreCardContainer) recentScoreCardContainer.innerHTML = '<p>아직 등록된 스코어가 없습니다. 새 스코어를 입력해주세요.</p>';
            if(scoreListBody) renderAllScores([], userId);
        }
    }, (error) => {
        console.error("Error fetching data: ", error);
        if(recentScoreCardContainer) recentScoreCardContainer.innerHTML = '<p>데이터를 불러오는 중 오류가 발생했습니다.</p>';
    });
}

function createRecentScoreCard(scoreData, userId) { 
    if (!scoreData || !recentScoreCardContainer) return;

    const totalPar = scoreData.holes.reduce((sum, hole) => sum + (hole.par || 0), 0);
    const totalOver = scoreData.totalScore - totalPar;

    let tableRows = '';
    let frontPar = 0, frontScore = 0;
    let backPar = 0, backScore = 0;

    for (let i = 0; i < 18; i++) {
        const holeData = scoreData.holes[i] || { hole: i + 1, par: 0, score: 0 };
        const over = holeData.score - holeData.par;

        tableRows += `
            <tr>
                <td>${holeData.hole}</td>
                <td>${holeData.par}</td>
                <td class="${over > 0 ? 'over' : over < 0 ? 'under' : 'even'}">${over === 0 ? '-' : (over > 0 ? `+${over}`: over)}</td>
                <td>${holeData.score}</td>
            </tr>
        `;

        if (holeData.hole <= 9) {
            frontPar += holeData.par;
            frontScore += holeData.score;
        } else {
            backPar += holeData.par;
            backScore += holeData.score;
        }

        if (holeData.hole === 9) {
            const frontOver = frontScore - frontPar;
            tableRows += `
                <tr class="summary-row">
                    <td>전반</td>
                    <td>${frontPar}</td>
                    <td class="${frontOver > 0 ? 'over' : frontOver < 0 ? 'under' : 'even'}">${frontOver === 0 ? 'Even' : (frontOver > 0 ? `+${frontOver}`: frontOver)}</td>
                    <td>${frontScore}</td>
                </tr>
            `;
        }
    }

    const backOver = backScore - backPar;
    tableRows += `
        <tr class="summary-row">
            <td>후반</td>
            <td>${backPar}</td>
            <td class="${backOver > 0 ? 'over' : backOver < 0 ? 'under' : 'even'}">${backOver === 0 ? 'Even' : (backOver > 0 ? `+${backOver}`: backOver)}</td>
            <td>${backScore}</td>
        </tr>
    `;

    const totalOverText = totalOver === 0 ? 'Even' : (totalOver > 0 ? `+${totalOver}` : totalOver);
    tableRows += `
        <tr class="total-summary-row">
            <td>총계</td>
            <td>${totalPar}</td>
            <td class="${totalOver > 0 ? 'over' : totalOver < 0 ? 'under' : 'even'}">${totalOverText}</td>
            <td>${scoreData.totalScore}</td>
        </tr>
    `;

    recentScoreCardContainer.innerHTML = `
        <div class="score-card detailed-view" data-id="${scoreData.id}">
            <div class="score-card-header">
                 <div class="score-card-header-info">
                    <h3>${scoreData.golfCourse}</h3>
                    <p>${new Date(scoreData.date).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })} ${scoreData.time || ''}</p>
                </div>
                <div class="score-card-actions">
                     <div class="score-card-final-score">${scoreData.totalScore}</div>
                </div>
            </div>
            <div class="score-card-details-table table-container">
                 <table>
                    <thead>
                        <tr>
                            <th>Hole</th>
                            <th>Par</th>
                            <th>Over</th>
                            <th>Score</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRows}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function renderAllScores(scores, userId) {
    if (!scoreListBody) return;
    scoreListBody.innerHTML = '';

    if (!scores || scores.length === 0) {
        scoreListBody.innerHTML = '<tr><td colspan="4">표시할 스코어가 없습니다.</td></tr>';
        return;
    }

    scores.forEach(scoreItem => {
        const tr = document.createElement('tr');
        tr.setAttribute('data-id', scoreItem.id);
        const totalOver = scoreItem.totalScore - (scoreItem.holes.reduce((sum, hole) => sum + (hole.par || 0), 0));
        const overUnderText = totalOver === 0 ? 'Even' : (totalOver > 0 ? `+${totalOver}` : totalOver);

        tr.innerHTML = `
            <td>${new Date(scoreItem.date).toLocaleDateString('ko-KR')}</td>
            <td>${scoreItem.golfCourse}</td>
            <td>${scoreItem.totalScore} (${overUnderText})</td>
            <td><a href="score-detail.html?userId=${userId}&scoreId=${scoreItem.id}" class="detail-btn-cell">상세</a></td>
        `;
        scoreListBody.appendChild(tr);
    });
}
