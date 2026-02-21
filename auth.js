import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js";
import { auth } from './firebase-config.js';

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const errorMessage = document.getElementById('error-message');

    // --- 방어 코드 --- 
    // 만약 이 페이지에 'login-form'이 존재하지 않는다면,
    // 이 스크립트는 auth.html이 아닌 다른 페이지에서 실행된 것이므로,
    // 오류를 방지하기 위해 여기서 즉시 실행을 중단합니다.
    if (!loginForm) {
        return;
    }

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = loginForm.email.value;
        const password = loginForm.password.value;
        
        if (errorMessage) {
            errorMessage.style.display = 'none';
        }

        try {
            await signInWithEmailAndPassword(auth, email, password);
            window.location.href = 'index.html';

        } catch (error) {
            console.error("Login error:", error);
            let message = "로그인 중 오류가 발생했습니다. 다시 시도해 주세요.";
            
            switch (error.code) {
                case 'auth/user-not-found':
                case 'auth/wrong-password':
                case 'auth/invalid-credential':
                    message = "이메일 또는 비밀번호가 올바르지 않습니다.";
                    break;
                case 'auth/invalid-email':
                    message = "유효하지 않은 이메일 주소입니다.";
                    break;
                case 'auth/too-many-requests':
                    message = "너무 많은 로그인을 시도했습니다. 잠시 후 다시 시도해 주세요.";
                    break;
            }
            
            if (errorMessage) {
                errorMessage.textContent = message;
                errorMessage.style.display = 'block';
            } else {
                // 혹시 모를 경우를 대비한 최후의 오류 알림
                alert(message);
            }
        }
    });
});
