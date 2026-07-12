const firebaseConfig = {
  apiKey: "AIzaSyDOxvgqdxMgGBL9togrKyotZDfdpBnY-ws",
  authDomain: "cyber-security-ch.firebaseapp.com",
  databaseURL: "https://cyber-security-ch-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "cyber-security-ch",
  storageBucket: "cyber-security-ch.firebasestorage.app",
  messagingSenderId: "238038692557",
  appId: "1:238038692557:web:4650e1f93f6545da2a6f84",
  measurementId: "G-MLL5FZ4H6M"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();

// Global State
let globalTeamsConfig = {};
let globalStoriesConfig = {};

// Initial setup to ensure the nodes exist in Firebase if empty
db.ref('cyber_stories_config').once('value').then(snapshot => {
    if (!snapshot.exists()) {
        const initialStories = {};
        const storyIds = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6'];
        storyIds.forEach(id => {
            initialStories[id] = { pin: '', views: 0 };
        });
        db.ref('cyber_stories_config').set(initialStories);
    }
});

// Real-time Listeners
db.ref('cyber_teams_config').on('value', (snapshot) => {
    globalTeamsConfig = snapshot.val() || {};
    if (typeof window.onTeamsUpdated === 'function') {
        window.onTeamsUpdated(globalTeamsConfig);
    }
});

db.ref('cyber_stories_config').on('value', (snapshot) => {
    globalStoriesConfig = snapshot.val() || {};
    if (typeof window.onStoriesUpdated === 'function') {
        window.onStoriesUpdated(globalStoriesConfig);
    }
});
