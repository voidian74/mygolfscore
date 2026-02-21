import { ref, get, update } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-database.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js";
import { auth, database } from './firebase-config.js';

document.addEventListener('DOMContentLoaded', () => {
    const editScoreForm = document.getElementById('edit-score-form');
    const loadingContainer = document.getElementById('loading-container');
    const scoreInputs = document.getElementById('score-inputs');
    const golfCourseInput = document.getElementById('golf-course');
    const dateInput = document.getElementById('date');
    const timeInput = document.getElementById('time');
    const isPublicCheckbox = document.getElementById('is-public-checkbox');
    const cancelBtn = document.getElementById('cancel-btn');

    const params = new URLSearchParams(window.location.search);
    const userId = params.get('userId');
    const scoreId = params.get('scoreId');

    if (!userId || !scoreId) {
        alert('잘못된 접근입니다. 스코어 정보를 찾을 수 없습니다.');
        window.location.href = 'index.html';
        return;
    }

    const scoreRef = ref(database, `scores/${userId}/${scoreId}`);

    const showLoading = () => {
        loadingContainer.style.display = 'block';
        editScoreForm.style.display = 'none';
    };

    const hideLoading = () => {
        loadingContainer.style.display = 'none';
        editScoreForm.style.display = 'block';
    };

    const getOverDisplay = (over) => {
        if (isNaN(over)) return '-';
        if (over === 0) return 'E';
        return over > 0 ? `+${over}` : over;
    };

    const updateSummariesAndScores = () => {
        let frontPar = 0, frontScore = 0;
        let backPar = 0, backScore = 0;

        for (let i = 1; i <= 18; i++) {
            const parInput = document.getElementById(`par${i}`);
            const overInput = document.getElementById(`over${i}`);
            const scoreCell = document.getElementById(`score${i}`);

            const par = parseInt(parInput.value) || 0;
            const over = parseInt(overInput.value) || 0;
            const newScore = par + over;
            scoreCell.textContent = newScore > 0 ? newScore : 0;

            if (i <= 9) {
                frontPar += par;
                frontScore += newScore;
            } else {
                backPar += par;
                backScore += newScore;
            }
        }

        document.getElementById('front-par').textContent = frontPar;
        document.getElementById('front-score').textContent = frontScore;
        document.getElementById('front-over').textContent = getOverDisplay(frontScore - frontPar);

        document.getElementById('back-par').textContent = backPar;
        document.getElementById('back-score').textContent = backScore;
        document.getElementById('back-over').textContent = getOverDisplay(backScore - backPar);

        const totalPar = frontPar + backPar;
        const totalScore = frontScore + backScore;
        document.getElementById('total-par').textContent = totalPar;
        document.getElementById('total-score-sum').textContent = totalScore;
        document.getElementById('total-over').textContent = getOverDisplay(totalScore - totalPar);
    };
    
    const createSpinner = (id, value, min, max) => {
        return `
            <div class="number-input-spinner">
                <button type="button" class="spinner-btn minus" data-target="${id}">-</button>
                <input type="number" id="${id}" value="${value}" ${min !== null ? `min="${min}"` : ''} ${max !== null ? `max="${max}"` : ''}>
                <button type="button" class="spinner-btn plus" data-target="${id}">+</button>
            </div>
        `;
    };

    const createTableRow = (hole, parVal, overVal, scoreVal) => {
        return `
            <tr>
                <td>${hole}</td>
                <td>${createSpinner(`par${hole}`, parVal, 1, 10)}</td>
                <td>${createSpinner(`over${hole}`, overVal, -10, 10)}</td>
                <td id="score${hole}" class="score-output">${scoreVal}</td>
            </tr>
        `;
    };
    
    const attachSpinnerEvents = () => {
        document.querySelectorAll('.spinner-btn').forEach(button => {
            button.addEventListener('click', () => {
                const targetInput = document.getElementById(button.dataset.target);
                if (targetInput) {
                    let currentValue = parseInt(targetInput.value) || 0;
                    const isMinus = button.classList.contains('minus');
                    const min = targetInput.hasAttribute('min') ? parseInt(targetInput.min) : null;
                    const max = targetInput.hasAttribute('max') ? parseInt(targetInput.max) : null;
                    
                    if (isMinus) {
                        currentValue--;
                        if (min !== null && currentValue < min) {
                            currentValue = min;
                        }
                    } else {
                        currentValue++;
                         if (max !== null && currentValue > max) {
                            currentValue = max;
                        }
                    }
                    targetInput.value = currentValue;
                    targetInput.dispatchEvent(new Event('input'));
                }
            });
        });
    };

    showLoading();

    onAuthStateChanged(auth, async (user) => {
        if (!user || user.uid !== userId) {
            alert('본인의 스코어만 수정할 수 있습니다.');
            window.location.href = 'index.html';
            return;
        }

        try {
            const snapshot = await get(scoreRef);
            if (snapshot.exists()) {
                const scoreData = snapshot.val();

                golfCourseInput.value = scoreData.golfCourse || '';
                dateInput.value = scoreData.date || '';
                timeInput.value = scoreData.time || '';
                isPublicCheckbox.checked = scoreData.isPublic || false;

                let tableContent = '';
                const holesData = scoreData.holes || [];
                let frontPar = 0, frontScore = 0, backPar = 0, backScore = 0;

                for (let i = 1; i <= 18; i++) {
                    const holeData = holesData[i-1] || { par: 0, score: 0 };
                    const currentPar = holeData.par || 0;
                    const currentScore = holeData.score || 0;
                    const currentOver = currentPar > 0 ? currentScore - currentPar : 0;

                    tableContent += createTableRow(i, currentPar, currentOver, currentScore);

                    if (i <= 9) {
                        frontPar += currentPar;
                        frontScore += currentScore;
                    } else {
                        backPar += currentPar;
                        backScore += currentScore;
                    }

                    if (i === 9) {
                         tableContent += `
                            <tr class="summary-row">
                                <td>전반</td>
                                <td id="front-par">${frontPar}</td>
                                <td id="front-over">${getOverDisplay(frontScore - frontPar)}</td>
                                <td id="front-score">${frontScore}</td>
                            </tr>
                        `;
                    }
                }
                
                 tableContent += `
                    <tr class="summary-row">
                        <td>후반</td>
                        <td id="back-par">${backPar}</td>
                        <td id="back-over">${getOverDisplay(backScore - backPar)}</td>
                        <td id="back-score">${backScore}</td>
                    </tr>
                    <tr class="total-summary-row">
                        <td>총계</td>
                        <td id="total-par">${frontPar + backPar}</td>
                        <td id="total-over">${getOverDisplay(frontScore + backScore - (frontPar + backPar))}</td>
                        <td id="total-score-sum">${frontScore + backScore}</td>
                    </tr>
                `;
                
                scoreInputs.innerHTML = tableContent;
                attachSpinnerEvents();

                for (let i = 1; i <= 18; i++) {
                     document.getElementById(`par${i}`).addEventListener('input', updateSummariesAndScores);
                    document.getElementById(`over${i}`).addEventListener('input', updateSummariesAndScores);
                }
                
                hideLoading();

            } else {
                alert('스코어 데이터를 찾을 수 없습니다.');
                window.location.href = 'index.html';
            }
        } catch (error) {
            console.error("Error fetching score data: ", error);
            alert("스코어 데이터를 불러오는 중 오류가 발생했습니다.");
            window.location.href = 'index.html';
        }
    });
    
    editScoreForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const holes = [];
        let totalScore = 0;
        for (let i = 1; i <= 18; i++) {
            const par = parseInt(document.getElementById(`par${i}`).value) || 0;
            const score = parseInt(document.getElementById(`score${i}`).textContent) || 0;
            holes.push({ hole: i, par, score });
            totalScore += score;
        }

        const updatedScoreData = {
            golfCourse: golfCourseInput.value,
            date: dateInput.value,
            time: timeInput.value,
            totalScore: totalScore,
            holes: holes,
            isPublic: isPublicCheckbox.checked,
            lastUpdated: new Date().toISOString()
        };

        try {
            await update(scoreRef, updatedScoreData);
            alert('스코어가 성공적으로 수정되었습니다.');
            window.location.href = `score-detail.html?userId=${userId}&scoreId=${scoreId}`;
        } catch (error) {
            console.error("Error updating score: ", error);
            alert('스코어 수정 중 오류가 발생했습니다.');
        }
    });

    cancelBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const isConfirmed = confirm('수정을 취소하시겠습니까? 변경사항이 저장되지 않습니다.');
        if (isConfirmed) {
            history.back();
        }
    });
});
