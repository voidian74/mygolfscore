import { ref, push, set } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-database.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js";
import { auth, database } from './firebase-config.js';

document.addEventListener('DOMContentLoaded', () => {
    const addScoreForm = document.getElementById('add-score-form');
    const scoreInputs = document.getElementById('score-inputs');
    const golfCourseInput = document.getElementById('golf-course');
    const dateInput = document.getElementById('date');
    const timeInput = document.getElementById('time');
    const isPublicCheckbox = document.getElementById('is-public-checkbox');
    const cancelBtn = document.getElementById('cancel-btn');
    let currentUser = null;

    onAuthStateChanged(auth, (user) => {
        if (user) {
            currentUser = user;
            initializePage();
        } else {
            alert("스코어를 기록하려면 먼저 로그인해야 합니다.");
            window.location.href = 'login.html';
        }
    });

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
            
            if (!parInput || !overInput || !scoreCell) continue;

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
                <input type="number" id="${id}" value="${value}" ${min !== null ? `min="${min}"` : ''} ${max !== null ? `max="${max}"` : ''} required>
                <button type="button" class="spinner-btn plus" data-target="${id}">+</button>
            </div>
        `;
    };

    const createTableRow = (hole, parVal, overVal, scoreVal) => {
        return `
            <tr>
                <td>${hole}</td>
                <td>${createSpinner(`par${hole}`, parVal, 3, 6)}</td>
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

    const initializePage = () => {
        let tableContent = '';
        let frontPar = 0, frontScore = 0, backPar = 0, backScore = 0;

        for (let i = 1; i <= 18; i++) {
            const defaultPar = 4;
            const defaultOver = 0;
            const defaultScore = defaultPar + defaultOver;

            tableContent += createTableRow(i, defaultPar, defaultOver, defaultScore);

            if (i <= 9) {
                frontPar += defaultPar;
                frontScore += defaultScore;
            } else {
                backPar += defaultPar;
                backScore += defaultScore;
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
    };

    addScoreForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentUser) {
            alert('로그인이 필요합니다.');
            return;
        }

        const holes = [];
        let totalScore = 0;
        for (let i = 1; i <= 18; i++) {
            const par = parseInt(document.getElementById(`par${i}`).value) || 0;
            const score = parseInt(document.getElementById(`score${i}`).textContent) || 0;
            holes.push({ hole: i, par, score });
            totalScore += score;
        }

        const newScoreRef = push(ref(database, 'scores/' + currentUser.uid));
        const newScoreData = {
            id: newScoreRef.key,
            userId: currentUser.uid,
            golfCourse: golfCourseInput.value,
            date: dateInput.value,
            time: timeInput.value,
            totalScore: totalScore,
            holes: holes,
            isPublic: isPublicCheckbox.checked, // 체크박스 상태 저장
            createdAt: new Date().toISOString()
        };

        try {
            await set(newScoreRef, newScoreData);
            alert('스코어가 성공적으로 저장되었습니다.');
            window.location.href = `score-detail.html?userId=${currentUser.uid}&scoreId=${newScoreRef.key}`;
        } catch (error) {
            console.error("Error saving score: ", error);
            alert('스코어 저장 중 오류가 발생했습니다.');
        }
    });

    cancelBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const isConfirmed = confirm('기록을 취소하시겠습니까? 작성한 내용은 저장되지 않습니다.');
        if (isConfirmed) {
            history.back();
        }
    });
});
