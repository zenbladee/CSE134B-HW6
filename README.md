# Sophia Hernandez Portfolio

## Build and preview Instruction

- Node version I tested with: v26.13.1
- Install dependencies: `npm install`
- Build: `npm run build`
- Preview the site: `npm run preview` (open the link it prints, which ends in `/CSE134B-HW6/`)
- Generated Output folder: `dist/`

## Rebuild checks

- **Shared layout (Part 1):** `src/layouts/BaseLayout.astro` has the `<head>`, nav, theme toggle and footer (the footer lives in `src/components/Footer.astro`). If I change a nav label there and rebuild, it changes on every page: [Home](https://zenbladee.github.io/CSE134B-HW6/), [About](https://zenbladee.github.io/CSE134B-HW6/about/), [Projects](https://zenbladee.github.io/CSE134B-HW6/projects/) and [Contact](https://zenbladee.github.io/CSE134B-HW6/contact/).
- **Collection source (Part 2):** `src/data/projects.json`. If I add an entry and rebuild, it shows up on the [projects index](https://zenbladee.github.io/CSE134B-HW6/projects/) and gets its own page at `/projects/<slug>/`, like [/projects/speaker/](https://zenbladee.github.io/CSE134B-HW6/projects/speaker/). The index is `src/pages/projects/index.astro` and every detail page comes from one template, `src/pages/projects/[slug].astro`.

## Portfolio Walkthrough

### 1. Visitor task and design decisions

My site is for recruiters and people in research who want to see some of the projects and reach out to me if they're interested in working with me. One task a visitor would do wold be accessing the split lamp projects page to check how frequently I've updated it. They can check how recent it is because of how many commits I've done and when I've done them.

Starting at the deployed homepage the links a visitor would use be clicking through the projects, about me section, and contact page. If the colors are too bright for them they can also click through the dark and light themes of the pages. 

I placed the web component in the Split-LAMP projects section because I think that is the project that would be interacted with the most. It showss the most receent updates to my research project by displaying the latest commits from the GitHub repo with dates and allows them to see up to the last 5 commits. 

The shared layout is `src/layouts/BaseLayout.astro` plus `src/components/Footer.astro`. Page content is in `src/pages/index.astro`, `about.astro`, `contact.astro`, `projects/index.astro` and `projects/[slug].astro`, and the project data is in `src/data/projects.json`. The Web Component is `public/repo-activity.js`.

At build time, Astro generates plain HTML for every page. In the browser, when the visitor uses the compoennet, `repo-activity.js` runs after the page loads and restores the saved commit count from `localStorage`. It also retrieves commits from the GitHub API.

### 2. Testing and failure recovery

I tested the component on the [Split-LAMP page](https://zenbladee.github.io/CSE134B-HW6/projects/split-lamp-primer-tool/).

- **Success:** the box says "showing the 3 most recent commits" and lists the commits with their dates. Each commit is a link to GitHub.
- **Blocked:** I turned on "Offline" in the devTools and changed the dropdown. The box showed the message "Could not load recent activity. Check your connection and try again." and a "try again" button.
- **Unblocked and retried:** I turned the internet back on and clicked "try again". The commits showed up without me reloading the page.
- **JS turned off:** the nav, the project text, the images and the links still worked. The commit box is replaced with a message that links to the commits on github. The dropdown is hidden because only JS shows it.

The code that handles this is the `load()` function in `public/repo-activity.js`. The `catch` part shows the error message and the "Try Again" button, and the button calls `load()` again. The message for when JavaScript is off is the `<noscript>` part in `src/pages/projects/[slug].astro`.

### 3. Technical explanation (Option B: Fetch and error handling)

`fetch()` only goes to `catch` when the internet fails. If the website answers with a 404 error for example, `fetch()` still counts that as a success, so it would not go to `catch` on its own. This is because fetch only catches network errors and we should look at reponse.ok instead. 

In `load()` in `public/repo-activity.js`, I check `if (!response.ok)` right after the `fetch`. If the answer was an error, I throw an error myself so it goes to the same `catch` as a network problem. 

If the check fails, the visitor gets "Could not load recent activity. Check your connection and try again." and a "Try again" button, instead of an empty box.

### 4. Changed requirement (Option A: The API is frequently unavailable)

**Design Decision:** if GitHub was down a lot, I don't want the box to just show an error. I would save the last commits that loaded in `localStorage` along with the time they were saved. If a new request fails, the box would show those saved commits with a message like "Showing saved data from (date). Live data is not available right now." The "Try again" button would be the same. This way the visitor can tell the data might be old.

**Technical approach:** only `public/repo-activity.js` would change. In `load()`, after a successful fetch, I would save the commits and `Date.now()`. In the `catch`, I would read the saved commits and show them. I would move the code that builds the list into its own `render()` function so the live data and the saved data both use it.

**Tradeoff:** saved data can be old, so the message has to always say when it was saved. `localStorage` can also be blocked, so I would wrap it in `try/catch`, like I already ddid do for the commit count.

**How I would test it:** load the page online once, turn on "offline" in devtools, and reload. The saved commits and the message should show. Then go back online and click "try again", and the message should disappear. Lastly I would clear `localStorage` and go offline again to check that the normal error message and github link still show.

### 5. AI code review

I gave the `load()` function from `public/repo-activity.js` to an claude with the prompt from the assignment. Here is its response:

![Screenshot of the AI's maintainability review of load() in repo-activity.js](docs/ai-review.png)

**What the AI recommended:** it said to split load into two smaller functions. One would be `fetchCommits()` for the fetch and error checks, and one would be `renderCommit()` for building each commit in the list. Then `load()` would only handle the loading, success and error messages. This matches my code, because right now `load()` does the fetching, checking and building the list all in one big function. The AI also said a few things already help, like checking `response.ok` and using `textContent` instead of `innerHTML`.

**Would I use it:** I would use it. I would only pull out `renderCommit()`, because how the commits look is the part I would most likely change later. The fetch and error part is short and easy to follow, so splitting it too would just make a small component harder to read.

**What I would test first:** that the list looks the same with 1, 3 and 5 commits, that the "offline" error and "try again" button still work and that changing the dropdown quickly still ends on the last number I picked.