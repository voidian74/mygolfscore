import { createUserWithEmailAndPassword, updateProfile } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js";
import { ref, set } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-database.js";
import { auth, database } from './firebase-config.js';

document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('register-form');
    const errorMessage = document.getElementById('error-message');

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const username = registerForm.username.value;
        const email = registerForm.email.value;
        const password = registerForm.password.value;
        const confirmPassword = registerForm['confirm-password'].value;

        errorMessage.style.display = 'none';

        if (password !== confirmPassword) {
            errorMessage.textContent = '비밀번호가 일치하지 않습니다.';
            errorMessage.style.display = 'block';
            return;
        }

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // 1. Update Firebase Auth profile
            await updateProfile(user, { displayName: username });

            // 2. Save user info to Realtime Database
            const userRef = ref(database, 'users/' + user.uid);
            await set(userRef, {
                username: username,
                email: email,
                createdAt: new Date().toISOString()
            });
            
            alert('회원가입이 완료되었습니다! 로그인 페이지로 이동합니다.');
            window.location.href = 'auth.html';

        } catch (error) {
            console.error("Registration error:", error);
            let message = "회원가입 중 오류가 발생했습니다. 다시 시도해 주세요.";
            switch (error.code) {
                case 'auth/email-already-in-use':
                    message = "이미 사용 중인 이메일 주소입니다.";
                    break;
                case 'auth/invalid-email':
                    message = "유효하지 않은 이메일 주소 형식입니다.";
                    break;
                case 'auth/weak-password':
                    message = "비밀번호는 6자리 이상이어야 합니다.";
                    break;
            }
            errorMessage.textContent = message;
            errorMessage.style.display = 'block';
        }
    });
});
