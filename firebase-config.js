import { initializeApp } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-database.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyAaWBQFmdETF8AdT5OgWRNIXnj-hghKnls",
    authDomain: "mygolfscore-7883e.firebaseapp.com",
    projectId: "mygolfscore-7883e",
    storageBucket: "mygolfscore-7883e.appspot.com",
    messagingSenderId: "721061325440",
    appId: "1:721061325440:web:24fea78149da5baeacd465",
    databaseURL : "https://mygolfscore-7883e-default-rtdb.asia-southeast1.firebasedatabase.app/"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export the necessary Firebase services
export const database = getDatabase(app);
export const auth = getAuth(app);
