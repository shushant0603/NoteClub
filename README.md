# Note Club

An English-writing practice app with AI feedback and a learner community. Practice essays, emails, stories, exam answers, or free writing; get a score, corrections, and vocabulary suggestions. Save reviewed writing privately, or choose to share it with other learners.

## Requirements

- Node.js 20 or newer
- MongoDB running locally or a MongoDB Atlas URI
- A Groq API key

## Run locally

1. From the project root, copy the backend environment example once:

   ```sh
   cp backend/.env.example backend/.env
   ```

   Set `GROQ_API_KEY` to your Groq API key, set `MONGODB_URI` to your local MongoDB or Atlas URI, and replace `JWT_SECRET` with a private random value of at least 32 characters. The sample MongoDB URI uses a local MongoDB server.

2. Start the API in a terminal:

   ```sh
   cd backend
   npm ci
   npm run dev
   ```

3. In a second terminal at the project root, copy the frontend environment example once and start Vite:

   ```sh
   cp my-project/.env.example my-project/.env
   cd my-project
   npm ci
   npm run dev
   ```

The app runs at `http://localhost:5173`, and the API runs at `http://localhost:3001`. Create an account to begin. `.env` files are local-only and ignored by Git. MongoDB must be available before the API starts.

## Install and use offline

- The frontend is a PWA. In Chrome, Edge, or Brave, use the app's **Install** button (or the browser's install control). In macOS Safari, use **Share → Add to Dock**.
- The VS Code embedded browser may not provide a native install prompt. Open the site in Chrome, Edge, or Safari; the navbar's **Install app** button also shows browser-specific guidance.
- The app shell and static assets are cached for repeat visits. After signing in once, your account session and writing draft are kept on that device so you can reopen the editor offline.
- Posts written offline are queued locally and are not shared automatically. Reconnect, then choose **Sync** in the navbar to publish them. AI review and community actions still need an internet connection.
- Vite's development service worker is enabled for local PWA testing. To test a clean install after changing the manifest or service worker, unregister the old worker in DevTools and reload.

## Practice and community

- The default **Community Feed** includes the daily topic, a writing shortcut, learner posts, grammar poll, word of the day, leaderboard, and topic suggestions.
- **Today's Topic** includes the current prompt and a 14-day archive. **Practice Studio** keeps AI-reviewed writing private, while **Saved** collects bookmarked community posts.
- **Write** opens a spacious, focused editor with the selected topic and vocabulary. Community posts can be opened in a full reading view with Cheer and comment actions.
- **AI quick review** calls Groq and saves a private review. Posting that same draft makes it public; direct posting also runs an AI review. Public posts show the author's display name and AI feedback.
- Learners can cheer, bookmark, and comment on public posts. Replies can be tagged as a **Grammar Tip** or **Cheer**.
- The feed includes five clearly marked example posts so the community layout feels active before real learners publish.

If the page says the community routes are out of date, the API process is still running older code. Stop that process with `Ctrl+C` in its terminal, then from the `backend` folder run `npm run dev` again and refresh the app. The Groq key is only used for AI writing reviews; MongoDB and the API serve the community features.

## Deploying to Render

- Deploy `backend` as a Web Service with `npm ci` as the build command and `npm start` as the start command. Set `MONGODB_URI`, `JWT_SECRET`, `GROQ_API_KEY`, and `CLIENT_ORIGIN` in the service environment. Render supplies `PORT`; the API listens on it after MongoDB connects.
- In MongoDB Atlas, allow the Render service's outbound IP addresses in **Network Access**. For a temporary connectivity test only, `0.0.0.0/0` allows connections from anywhere; restrict it again for production and use a database user with a strong password.
- Set the frontend's `VITE_API_URL` to the deployed API origin, such as `https://your-api.onrender.com` (do not append `/api`). This is a frontend build-time setting, not a backend setting.
- If Render reports “No open ports” while MongoDB connection fails, fix the Atlas network access/URI first; the API does not begin listening until its MongoDB connection succeeds.

Writing topics and drafts are sent to Groq for feedback. Use a private MongoDB instance and review Groq's data handling terms before submitting sensitive writing. The AI score and suggestions can be wrong; use them as practice feedback, not as a definitive assessment.
