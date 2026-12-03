# Explore Mumbai – Tourism Quiz Mock Site

## Run
Open `index.html` in a modern browser. No build step or server is required.

## Three screens
1. Login + embedded YouTube learning video.
2. 20-question quiz with timer, answer navigation and submission.
3. Score summary and answer review.

## Local storage
The demo stores the participant's name and email in the browser's `localStorage` under `mumbaiQuizUser`. It does not send data to a server.

## Notes
- The video is embedded from YouTube using the supplied video ID.
- The questions are illustrative sample content and should be reviewed against the approved Mumbai Tourism syllabus before real use.
- This is a front-end prototype. It does not provide secure authentication, server-side scoring, real certificate issuance, anti-cheat enforcement or reliable screenshot prevention.
- To clear the saved demo login, open browser developer tools and run: `localStorage.removeItem('mumbaiQuizUser')`.
