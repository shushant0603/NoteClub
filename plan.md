Build a modern, lively, community-first English writing practice web application called **"English Coach"**. 

### 1. Core Vibe & Design Philosophy
- **No bloated marketing hero sections** or awkward floating cards. Open directly into an active, app-first social community layout inspired by **Peerlist, Substack Notes, and Reddit**.
- Clean, calm, editorial aesthetic that feels welcoming for daily English learners to write, share, and give each other feedback.

### 2. Color Palette & Design System
- **App Background:** Warm off-white (`#F7F7F5`)
- **Card Surface:** Pure white (`#FFFFFF`) with crisp `1px solid #E5E7EB` borders, `12px` border-radius, and subtle shadow (`0 1px 2px rgba(0,0,0,0.04)`).
- **Primary Brand Accent:** Deep Emerald Teal (`#0F766E`), Hover (`#115E59`), Soft Tint (`#F0FDFA`), Border Tint (`#CCFBF1`).
- **Today's Topic / Streak Accent:** Warm Amber (`#D97706`), Soft Amber Tint (`#FEF3C7`), Deep Amber Text (`#92400E`).
- **Text Hierarchy:**
  - Primary Ink: `#111827`
  - Secondary Body: `#374151`
  - Muted Metadata: `#6B7280`
- **Semantic Badges:**
  - AI Coach Note box: Soft Indigo/Teal tint (`#F0FDFA` with `#0F766E` left border or icon).
  - `💡 Grammar Tip` comment tag: Amber tint (`#FEF3C7` bg, `#92400E` text).
  - `👏 Cheer` comment tag: Emerald tint (`#ECFDF5` bg, `#065F46` text).

### 3. Typography
- **UI, Headings, Buttons:** `Inter` or `Plus Jakarta Sans` (clean geometric sans-serif).
- **Post Body & Writing Editor:** `Newsreader` or `Lora` (editorial serif) for comfortable reading and writing.
- **Timers, Streaks & Scores:** Tabular numerals (`font-variant-numeric: tabular-nums`).

### 4. Layout Structure (3-Column Responsive App Shell)
- **Sticky Top Navbar (56px height, white bg, bottom border `#E5E7EB`):**
  - Left: App logo (`English Coach`) with a subtle feather/spark icon.
  - Center: Compact search bar (`Search posts, topics, or learners...`).
  - Right: Streak badge (`🔥 5 Day Streak`), primary `+ Write` button (`#0F766E`), and user avatar/menu.
- **Left Sidebar (220px, sticky on desktop):**
  - Main Navigation tabs:
    1. `Community Feed` (Active default)
    2. `Today's Topic` (Includes Past Topics Archive)
    3. `Practice Studio` (Private distraction-free AI-coached workspace)
    4. `Saved` (Bookmarked posts)
  - Category Filter pills: `All`, `Today's Topic`, `Journal`, `Email`, `Opinion`, `Story`.
  - Compact "Weekly Writing Goal" card (e.g., `3 / 5 posts this week` with progress bar).
- **Center Main Column (max-width `640px`, fluid):**
  - Houses the Pinned Daily Topic, Inline Composer, and Community Feed.
- **Right Sidebar (300px, sticky on desktop):**
  - **Quick Grammar Poll Widget:** Interactive 1-question daily grammar quiz (e.g., *"Which is correct? 'I look forward to meet you' vs 'I look forward to meeting you'"*) with instant vote percentages and explanation.
  - **Word of the Day Card:** Word, pronunciation, short meaning, and 1 example sentence.
  - **Top Writers Leaderboard:** Top 3-5 active community members with streak count and posts.
  - **Suggest Tomorrow's Topic CTA:** Button that opens a modal to submit/upvote tomorrow's daily prompt.

### 5. Key Components & Interactive Features
1. **🔥 Pinned "Today's Topic" Card (Top of Feed):**
   - Visually distinct card (deep emerald gradient `#0F766E` to `#134E4A` with white text, or warm amber-accented card).
   - Displays: `TODAY'S TOPIC` badge, live countdown timer to midnight (e.g., `11h 42m left`), participant count (`42 learners wrote today`), Prompt Title, and 1-line description.
   - **Clickable Bonus Vocab Chips** (e.g., `in hindsight`, `resilient`, `turning point`)—clicking a chip inserts that phrase directly into the inline composer.
   - Primary CTA button: `Write on Today's Topic ✍️` (scrolls to/focuses the composer and tags the post).
2. **Inline Feed Composer:**
   - Directly below Today's Topic. Lets users pick a tag (`Today's Topic`, `Journal`, `Email`, `Free Write`), type an optional title, and write their piece in a clean serif textarea with a live word counter.
   - Two action buttons:
     - `✨ AI Quick Review`: Analyzes the draft and displays an inline score (e.g., `86/100`) + 2 concise, actionable grammar/phrasing tips before posting.
     - `Post to Community`: Publishes the post immediately to the top of the feed and increments the user's streak.
3. **Community Post Cards:**
   - Header: Author avatar, name, timestamp, category pill, and subtle AI Score badge (e.g., `88/100`).
   - Body: Bold title + readable serif paragraph(s).
   - Compact **AI Coach Note** strip at the bottom of the text (1-line constructive feedback).
   - Action Footer: Interactive `Cheer/Like` button with count, `Comment` toggle with count, `Bookmark/Save` toggle.
   - **Expandable Peer Comments:** Users can read comments and post their own reply tagged as either `💡 Grammar Tip` or `👏 Cheer`.
4. **Practice Studio Tab (Private Mode):**
   - Clean 2-column split: Distraction-free document editor on the left, live AI Coach feedback panel (Clarity, Grammar, Natural Phrasing, Suggested Rewrite) + Private History list on the right.

### 6. Technical Requirements
- Build with **React, Tailwind CSS, and Lucide React icons** (or clean single-file HTML/CSS/JS if requested).
- Pre-populate with 4–5 realistic, warm sample community posts from Indian & global learners so the feed feels alive on first load.
- Fully responsive: collapse left/right sidebars cleanly on mobile/tablet into a top/bottom navigation bar.