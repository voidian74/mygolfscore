import { ref, get, remove } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-database.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js";
import { auth, database } from './firebase-config.js';

document.addEventListener('DOMContentLoaded', () => {
    const loadingContainer = document.getElementById('loading-container');
    const scoreCardContent = document.getElementById('score-card-content');
    const golfCourseEl = document.getElementById('golf-course');
    const scoreDateEl = document.getElementById('score-date');
    const totalScoreEl = document.getElementById('total-score');
    const scoreTableBody = document.getElementById('score-table-body');
    const isPublicDisplay = document.getElementById('is-public-display');
    const editScoreBtn = document.getElementById('edit-score-btn');
    const deleteScoreBtn = document.getElementById('delete-score-btn');

    const params = new URLSearchParams(window.location.search);
    const userId = params.get('userId');
    const scoreId = params.get('scoreId');

    if (!scoreId || !userId) {
        loadingContainer.textContent = '오류: 스코어 정보를 찾을 수 없습니다.';
        return;
    }

    const scoreRef = ref(database, `scores/${userId}/${scoreId}`);

    onAuthStateChanged(auth, (user) => {
        if (user && user.uid === userId) {
            if(editScoreBtn) editScoreBtn.style.display = 'inline-block';
            if(deleteScoreBtn) deleteScoreBtn.style.display = 'inline-block';
            
            if(editScoreBtn) editScoreBtn.href = `edit-score.html?userId=${userId}&scoreId=${scoreId}`;

            if(deleteScoreBtn) {
                deleteScoreBtn.addEventListener('click', async () => {
                    const isConfirmed = confirm('정말로 이 스코어를 삭제하시겠습니까? 되돌릴 수 없습니다.');
                    if (isConfirmed) {
                        try {
                            await remove(scoreRef);
                            alert('스코어가 성공적으로 삭제되었습니다.');
                            window.location.href = 'index.html';
                        } catch (error) {
                            console.error("Error deleting score: ", error);
                            alert('스코어 삭제 중 오류가 발생했습니다.');
                        }
                    }
                });
            }
        } 
    });

    get(scoreRef).then((snapshot) => {
        if (snapshot.exists()) {
            const scoreData = snapshot.val();

            golfCourseEl.textContent = scoreData.golfCourse;
            scoreDateEl.textContent = `${new Date(scoreData.date).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })} ${scoreData.time || ''}`;
            totalScoreEl.textContent = scoreData.totalScore;
            isPublicDisplay.checked = scoreData.isPublic || false;

            let tableRowsHTML = '';
            let frontPar = 0, frontScore = 0;
            let backPar = 0, backScore = 0;

            for (let i = 0; i < 18; i++) {
                const holeData = scoreData.holes[i] || { hole: i + 1, par: 0, score: 0 };
                const over = holeData.score - holeData.par;

                tableRowsHTML += `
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
                    tableRowsHTML += `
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
            tableRowsHTML += `
                <tr class="summary-row">
                    <td>후반</td>
                    <td>${backPar}</td>
                    <td class="${backOver > 0 ? 'over' : backOver < 0 ? 'under' : 'even'}">${backOver === 0 ? 'Even' : (backOver > 0 ? `+${backOver}`: backOver)}</td>
                    <td>${backScore}</td>
                </tr>
            `;

            const totalPar = frontPar + backPar;
            const totalOver = scoreData.totalScore - totalPar;
            const totalOverText = totalOver === 0 ? 'Even' : (totalOver > 0 ? `+${totalOver}` : totalOver);
            tableRowsHTML += `
                <tr class="total-summary-row">
                    <td>총계</td>
                    <td>${totalPar}</td>
                     <td class="${totalOver > 0 ? 'over' : totalOver < 0 ? 'under' : 'even'}">${totalOverText}</td>
                    <td>${scoreData.totalScore}</td>
                </tr>
            `;

            scoreTableBody.innerHTML = tableRowsHTML;

            loadingContainer.style.display = 'none';
            scoreCardContent.style.display = 'block';

        } else {
            loadingContainer.textContent = "해당 스코어 데이터를 찾을 수 없습니다.";
        }
    }).catch((error) => {
        console.error("Error fetching score details: ", error);
        loadingContainer.textContent = "스코어 정보를 불러오는 중 오류가 발생했습니다.";
    });
});
