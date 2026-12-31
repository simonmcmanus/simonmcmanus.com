---
date: 2026-12-31
title: "Building Epping Forest Finds with AI agents"
summary: "What building an offline-first map of Epping Forest with AI agents taught me about the changing role of engineers, and why good engineering matters more than ever."
image: /pictures/epping-forest-finds/share.jpg
tags: ["epping-forest", "pwa", "offline", "maps", "claude", "ai", "javascript", "simonmcmanus", "post"]
# Shown under the title on the home page.
shots:
  - { src: /pictures/epping-forest-finds/screens/nearby-film.webp, film: /pictures/epping-forest-finds/screens/nearby.mp4, alt: "The app showing what is nearby on a map and in a list" }
  - { src: /pictures/epping-forest-finds/screens/tree-film.webp, film: /pictures/epping-forest-finds/screens/tree.mp4, alt: "An old oak in the app, with the route to it and its age" }
  - { src: /pictures/epping-forest-finds/screens/walk-film.webp, film: /pictures/epping-forest-finds/screens/walk.mp4, alt: "A walk in the app: five stops along a route on the map" }
  - { src: /pictures/epping-forest-finds/screens/plaque-film.webp, film: /pictures/epping-forest-finds/screens/plaque.mp4, alt: "A blue plaque in the app, with its story" }
  - { src: /pictures/epping-forest-finds/screens/town-film.webp, film: /pictures/epping-forest-finds/screens/town.mp4, alt: "The app’s page for Loughton" }
scripts: [timeline, notes]
---



Back in March, we were walking in Epping Forest looking for the cows. We were relying on an app to find them, but it needed an internet connection and we kept losing signal. I was also curious about the numbered tags on the trees. That got me thinking about what an offline-first app for the forest might look like.


<div class="post-photo-pair">
<a class="note-card cow-photo-frame" href="/pictures/epping-forest-finds/epping-longhorns-960.webp" aria-label="Open the full-size photo of longhorn cattle in Epping Forest" style="--pen:var(--gold);max-width:330px;aspect-ratio:4/3;padding:0;background:transparent;margin-inline:auto">
<img class="note-picture" src="/pictures/epping-forest-finds/epping-longhorns-960.webp" alt="Longhorn cattle in Epping Forest" width="960" height="720" loading="eager">
<svg class="pen" aria-hidden="true" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="M12 11C70 7 150 13 214 8S292 9 309 12C313 50 306 96 311 134S310 178 307 189C240 194 176 186 118 191S38 187 10 190C6 150 13 108 9 70S9 26 13 8"></path><path class="pen-b" d="M9 13C62 9 120 8 182 12S280 6 311 10C308 48 313 88 308 128S313 172 310 192C250 187 190 193 130 189S50 194 12 188C14 146 7 110 11 74S7 30 10 9"></path></svg>
</a>
<a class="note-card cow-photo-frame tree-tag-photo-frame" href="/pictures/epping-forest-finds/tree-tag-example.jpg" aria-label="Open the full-size photo of a numbered tree tag" style="--pen:var(--gold);aspect-ratio:1200/813;padding:0;background:transparent;margin-inline:auto">
<img class="note-picture" src="/pictures/epping-forest-finds/tree-tag-example.jpg" alt="A numbered metal tree tag attached to the bark of an Epping Forest tree" width="1200" height="813" loading="eager">
<svg class="pen" aria-hidden="true" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="M12 11C70 7 150 13 214 8S292 9 309 12C313 50 306 96 311 134S310 178 307 189C240 194 176 186 118 191S38 187 10 190C6 150 13 108 9 70S9 26 13 8"></path><path class="pen-b" d="M9 13C62 9 120 8 182 12S280 6 311 10C308 48 313 88 308 128S313 172 310 192C250 187 190 193 130 189S50 194 12 188C14 146 7 110 11 74S7 30 10 9"></path></svg>
</a>
</div>

Nine months later, [Epping Forest Finds](https://www.eppingforestfinds.uk/places/) is a complex app with maps, walking routes, local history and native apps. It can even tell you which monarch was on the throne when a nearby veteran tree took root, based on its estimated age. I've built it largely from my phone, often while walking through the forest or sitting on a train. I've made just one manual code change, to fix a CSS bug I was struggling to describe.

<a href="/pictures/epping-forest-finds/screens/tree.webp" style="display:block;width:min(100%,450px);margin-inline:auto"><img src="/pictures/epping-forest-finds/monarch-tree-panel.webp" alt="English oak tree detail: estimated age about 212 years, girth 5.29 metres. Probably took root in George III’s reign and was already growing when Queen Victoria came to the throne in 1837. A portrait of George III appears alongside the text." width="450" height="265"></a>

Stand anywhere in Epping Forest and the app shows you what's nearby: veteran trees, blue plaques, pubs and, of course, the cows. Pick a place that interests you and the app helps you navigate to it. It brings together tree data from the City of London Corporation and information from other sources. The map is free to explore without an account, even offline once the data has been downloaded.

<p class="try-it"><a href="https://www.eppingforestfinds.uk/places/">Open Epping Forest Finds</a></p>

<div class="screen-fan">
<ul aria-label="Four screens from the app, each with a short film">
<li><a class="screen" href="/pictures/epping-forest-finds/screens/nearby.mp4" data-poster="/pictures/epping-forest-finds/screens/nearby-film.webp" style="--i:0;--left:1%;--down:56px;--turn:-5deg"><img src="/pictures/epping-forest-finds/screens/nearby.webp" alt="The Nearby screen: your position on the map, a circle of what is within reach and a list of the closest trees" width="480" height="2196"><span>Nearby</span></a></li>
<li><a class="screen" href="/pictures/epping-forest-finds/screens/tree.mp4" data-poster="/pictures/epping-forest-finds/screens/tree-film.webp" style="--i:1;--left:25%;--down:30px;--turn:-3deg"><img src="/pictures/epping-forest-finds/screens/tree.webp" alt="A veteran oak, tag 20863: the route to it, its age and the king on the throne when it took root" width="480" height="1975"><span>Old oak</span></a></li>
<li><a class="screen" href="/pictures/epping-forest-finds/screens/plaque.mp4" data-poster="/pictures/epping-forest-finds/screens/plaque-film.webp" style="--i:2;--left:49%;--down:30px;--turn:3deg"><img src="/pictures/epping-forest-finds/screens/plaque.webp" alt="The blue plaque for Thomas Willingale, with its story and the way to it" width="480" height="2825"><span>Plaque</span></a></li>
<li><a class="screen" href="/pictures/epping-forest-finds/screens/town.mp4" data-poster="/pictures/epping-forest-finds/screens/town-film.webp" style="--i:3;--left:73%;--down:56px;--turn:5deg"><img src="/pictures/epping-forest-finds/screens/town.webp" alt="The Loughton page: its border on the map, counts of trees and pubs, and its story" width="480" height="2058"><span>A town</span></a></li>
</ul>
</div>

*Each one is a whole screen from the app. Tap one to see it move.*

There's a community side to the app too. Beta members can follow walking routes and earn coins by verifying trees, adding new finds and helping correct the map. It's a way of rewarding people for improving the data as they explore. Collect enough coins and you unlock the next rank, each with its own illustrated coin.

<div class="community-showcase" role="group" aria-label="The seven coin ranks, in order" style="display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:16px 8px;margin:24px 0;text-align:center">
<figure style="flex:0 1 calc((100% - 48px)/7);min-width:70px;max-width:100px;margin:0"><a class="rank-coin" href="/pictures/epping-forest-finds/coins/seedling.webp"><img src="/pictures/epping-forest-finds/coins/seedling.webp" alt="Seedling coin with a sprouting acorn" width="256" height="256" loading="lazy"></a><figcaption style="font-size:clamp(12px,3vw,14px);line-height:1.2;margin-top:5px">Seedling<span style="display:block;font-size:12px;margin-top:4px">0 coins</span></figcaption></figure>
<figure style="flex:0 1 calc((100% - 48px)/7);min-width:70px;max-width:100px;margin:0"><a class="rank-coin" href="/pictures/epping-forest-finds/coins/sapling.png"><img src="/pictures/epping-forest-finds/coins/sapling.png" alt="Sapling coin with an oak leaf and acorn" width="256" height="256" loading="lazy"></a><figcaption style="font-size:clamp(12px,3vw,14px);line-height:1.2;margin-top:5px">Sapling<span style="display:block;font-size:12px;margin-top:4px">25 coins</span></figcaption></figure>
<figure style="flex:0 1 calc((100% - 48px)/7);min-width:70px;max-width:100px;margin:0"><a class="rank-coin" href="/pictures/epping-forest-finds/coins/woodward.webp"><img src="/pictures/epping-forest-finds/coins/woodward.webp" alt="Woodward gold coin with an oak tree and crossed tools" width="256" height="256" loading="lazy"></a><figcaption style="font-size:clamp(12px,3vw,14px);line-height:1.2;margin-top:5px">Woodward<span style="display:block;font-size:12px;margin-top:4px">60 coins</span></figcaption></figure>
<figure style="flex:0 1 calc((100% - 48px)/7);min-width:70px;max-width:100px;margin:0"><a class="rank-coin" href="/pictures/epping-forest-finds/coins/warden.png"><img src="/pictures/epping-forest-finds/coins/warden.png" alt="Warden gold coin with crowned oak leaf shield" width="256" height="256" loading="lazy"></a><figcaption style="font-size:clamp(12px,3vw,14px);line-height:1.2;margin-top:5px">Warden<span style="display:block;font-size:12px;margin-top:4px">120 coins</span></figcaption></figure>
<figure style="flex:0 1 calc((100% - 48px)/7);min-width:70px;max-width:100px;margin:0"><a class="rank-coin" href="/pictures/epping-forest-finds/coins/verderer.png"><img src="/pictures/epping-forest-finds/coins/verderer.png" alt="Verderer coin with an oak tree and horn" width="256" height="256" loading="lazy"></a><figcaption style="font-size:clamp(12px,3vw,14px);line-height:1.2;margin-top:5px">Verderer<span style="display:block;font-size:12px;margin-top:4px">250 coins</span></figcaption></figure>
<figure style="flex:0 1 calc((100% - 48px)/7);min-width:70px;max-width:100px;margin:0"><a class="rank-coin" href="/pictures/epping-forest-finds/coins/conservator.png"><img src="/pictures/epping-forest-finds/coins/conservator.png" alt="Conservator coin with an oak tree and scroll" width="256" height="256" loading="lazy"></a><figcaption style="font-size:clamp(12px,3vw,14px);line-height:1.2;margin-top:5px">Conservator<span style="display:block;font-size:12px;margin-top:4px">500 coins</span></figcaption></figure>
<figure style="flex:0 1 calc((100% - 48px)/7);min-width:70px;max-width:100px;margin:0"><a class="rank-coin" href="/pictures/epping-forest-finds/coins/master-of-the-forest.webp"><img src="/pictures/epping-forest-finds/coins/master-of-the-forest.webp" alt="Master of the Forest coin with a crowned oak tree and deer" width="256" height="256" loading="lazy"></a><figcaption style="font-size:clamp(12px,3vw,14px);line-height:1.2;margin-top:5px">Master of the Forest<span style="display:block;font-size:12px;margin-top:4px">1,000 coins</span></figcaption></figure>
</div>

If you'd like to try the community features and start earning coins, you can sign up for early access.

<p class="try-it"><a href="https://www.eppingforestfinds.uk/#signup">Sign up for the beta</a></p>

I started the project sceptical about whether AI could maintain a complex codebase as it grew. What surprised me was how much my own role changed. I spent less time thinking about how to write the code and more time thinking about how to give agents the context, constraints and feedback they needed to work reliably.

Here's what I learnt.



## <img class="post-title-doodle" src="/icons/doodles/post-complexity.svg" alt="" width="52" height="52"> Managing complexity


I'd never seen a rate of change like this on a personal project. At times I had 20 pull requests waiting for me to review. We repeatedly hit [GitHub Actions limits](https://docs.github.com/en/actions/reference/limits) that stopped CI running, despite usage of standard runners being [free and unlimited for public repositories](https://docs.github.com/en/actions/how-tos/write-workflows/choose-where-workflows-run/choose-the-runner-for-a-job).

Early in the project, adding one feature often broke another. Tests helped, but what made the biggest difference was spec-driven development.

I didn't write the specs myself. I asked the agents to maintain a written spec for each part of the app, tell me when they were changing it, and make sure the implementation matched the spec. Reviewers check changes against it, and tests check what a person would see, including screenshots on mobile and desktop.

Keeping the intent and the reasoning close to the code also makes it much easier to switch between Claude and ChatGPT. The context belongs to the project, not the chat.


## <img class="post-title-doodle" src="/icons/doodles/post-constraints.svg" alt="" width="52" height="52"> Constraints 


I wanted the agents to make technical decisions without involving me in every choice. Four constraints gave them the freedom to do that while keeping the project on track. None were hard rules. When it made sense to bend one, we'd discuss the trade-offs and agree on an exception.

### Keep the technology simple <img class="post-subtitle-doodle" src="/icons/doodles/post-sub-plain-code.svg" alt="" width="40" height="40">

My guidance was to keep the technology simple, favouring plain HTML, CSS and JavaScript. Sharing a web codebase across the platforms meant most changes could be tested in a browser without waiting for a native app build.

### Offline first <img class="post-subtitle-doodle" src="/icons/doodles/post-sub-offline.svg" alt="" width="40" height="40">

The map is drawn from downloaded data rather than map tiles, so it works without a signal once the data is cached. Live information, such as cow locations and train departures, still needs a connection.

### Progressive enhancement <img class="post-subtitle-doodle" src="/icons/doodles/post-sub-enhancement.svg" alt="" width="40" height="40">

Place, town and category pages contain useful HTML before JavaScript runs, with some render functions reused in the browser. That gave us lots of search-engine-friendly pages almost for free. When I search for 'pubs in Epping Forest', [our pubs page](https://www.eppingforestfinds.uk/nearby/pubs) already appears in the results, without any dedicated SEO work for that search. The new 3D map I'm working on also falls back to 2D on slower connections, in data-saving mode or on less capable devices.

<div class="post-map-comparison" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px;align-items:start">
<figure style="margin:0;min-width:0"><a href="/pictures/epping-forest-finds/2d-map-chingford-preview.webp"><img src="/pictures/epping-forest-finds/2d-map-chingford-preview.webp" alt="Chingford in 2D data-saving mode, showing café location pins alongside the Nearby list" width="1420" height="900" loading="lazy"></a><figcaption style="font-size:16px;margin-top:6px">2D map (cafés, data-saving fallback)</figcaption></figure>
<figure style="margin:0;min-width:0"><a href="/pictures/epping-forest-finds/3d-map-chingford-preview.webp"><img src="/pictures/epping-forest-finds/3d-map-chingford-preview.webp" alt="The 3D Chingford map showing the same café filter and Nearby list, with woodland, buildings and railway" width="1420" height="900" loading="lazy"></a><figcaption style="font-size:16px;margin-top:6px">3D map (same café filter, work in progress)</figcaption></figure>
</div>

### Design system <img class="post-subtitle-doodle" src="/icons/doodles/post-sub-design-system.svg" alt="" width="40" height="40">

Agents often created new components instead of reusing existing ones, so I made reuse or extension a constraint. The [design system](https://www.eppingforestfinds.uk/design-system/) shows real components in their different states, and tests enforce shared colours and spacing.

<a href="/pictures/epping-forest-finds/design-system-nearby-states.webp"><img src="/pictures/epping-forest-finds/design-system-nearby-states.webp" alt="The same Nearby list item in six states: default, verified, reported, out of radius, no distance, and a tree with its tag, with source and CSS references" width="1320" height="1072" loading="lazy"></a>


## <img class="post-title-doodle" src="/icons/doodles/post-workflow.svg" alt="" width="52" height="52"> Working with agents





### How I work with them <img class="post-subtitle-doodle" src="/icons/doodles/post-sub-voice-work.svg" alt="" width="40" height="40">

I work with [Claude Code](https://claude.com/claude-code) through a single coordinator, mostly by voice. I explain what I want and give feedback on what I see, rather than managing individual agents. The coordinator distributes independent work across separate threads and leads so as much as possible can run in parallel. It keeps threads short for efficiency and batches related changes into pull requests to minimise my review overhead.

Much like working with engineers, I got the best results by giving the agents problems to solve rather than solutions to implement. I'd ask them to prototype several different approaches, then explain what I liked about each one. That gave them room to explore ideas I hadn't considered, while I could steer towards the experience I wanted.

For the 3D map, I asked how we could keep the forest recognisable without obscuring paths and ponds. From the prototypes I chose low decorative groves, with veteran trees shown as location pins when the tree filter is enabled.

I enabled Claude Code's [experimental agent teams](https://code.claude.com/docs/en/agent-teams) using `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` in `.claude/settings.json`. This lets longer-running teammates communicate directly with each other when they need to coordinate. Smaller, self-contained tasks still use ordinary subagents.

### Fast feedback <img class="post-subtitle-doodle" src="/icons/doodles/post-sub-fast-feedback.svg" alt="" width="40" height="40">

As execution time shrinks, getting the intent right becomes even more important. Agents can go a long way in the wrong direction before I've seen anything. I think of this as shifting left beyond testing, towards validating intent. Sharing context, explaining the problem and exploring prototypes all help me establish that the agents understand what I'm trying to achieve before they commit to an implementation.

Most of the work happens in remote environments, so it can run in parallel without waiting on my laptop. An implementer pushes a draft pull request early, giving me a [Netlify](https://www.netlify.com/) preview I can test on my phone while the agents review the implementation and run their own tests. When I'm happy and the reviews are complete, I mark the PR as ready to trigger the full CI run and generate visual snapshots.



### The team <img class="post-subtitle-doodle" src="/icons/doodles/post-sub-team.svg" alt="" width="40" height="40">

<figure class="workflow-diagram">
<svg class="workflow-feedback-loop workflow-feedback-coordinator" aria-hidden="true" focusable="false"><path class="workflow-feedback-line"></path><path class="workflow-feedback-arrow"></path><text>Feedback to coordinator</text></svg>
<svg class="workflow-feedback-loop workflow-feedback-specialist" aria-hidden="true" focusable="false"><path class="workflow-feedback-line"></path><path class="workflow-feedback-arrow"></path><text>Specialist feedback</text></svg>
<div class="workflow-card workflow-me"><svg class="workflow-ink" aria-hidden="true" focusable="false" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="M12 11C70 7 150 13 214 8S292 9 309 12C313 50 306 96 311 134S310 178 307 189C240 194 176 186 118 191S38 187 10 190C6 150 13 108 9 70S9 26 13 8"></path><path class="pen-b" d="M9 13C62 9 120 8 182 12S280 6 311 10C308 48 313 88 308 128S313 172 310 192C250 187 190 193 130 189S50 194 12 188C14 146 7 110 11 74S7 30 10 9"></path></svg><img src="/icons/doodles/workflow-me.svg" alt="" width="52" height="52"><div><strong>Me</strong><p>Say what I want, often by voice.</p></div></div>
<svg class="workflow-arrow" aria-hidden="true" focusable="false" viewBox="0 0 42 34"><path d="M20 3Q16 14 21 29M11 20Q16 25 21 30L30 20"></path></svg>
<div class="workflow-card workflow-coordinator"><svg class="workflow-ink" aria-hidden="true" focusable="false" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="M9 13C62 9 120 8 182 12S280 6 311 10C308 48 313 88 308 128S313 172 310 192C250 187 190 193 130 189S50 194 12 188C14 146 7 110 11 74S7 30 10 9"></path><path class="pen-b" d="M14 9C90 13 140 6 206 10S288 12 307 8C312 40 307 92 312 126S306 176 311 188C262 193 204 187 146 192S60 188 9 192C11 158 7 112 12 78S12 34 8 11"></path></svg><img src="/icons/doodles/workflow-coordinator.svg" alt="" width="52" height="52"><div><strong>Coordinator</strong><p>One chat for the whole project. Keeps threads short for efficiency, batches related work into PRs to minimise review overhead, and spreads independent work across threads to run in parallel.</p></div></div>
<div class="workflow-parallel-label workflow-lead-label">Parallel leads, one per thread</div>
<svg class="workflow-lead-fork" aria-hidden="true" focusable="false" viewBox="0 0 540 44" preserveAspectRatio="none"><path d="M270 2Q267 11 270 17M270 17Q180 20 90 20Q87 20 90 39M270 17V39M270 17Q360 20 450 20Q447 20 450 39M82 31l8 8 8-8M262 31l8 8 8-8M442 31l8 8 8-8"></path></svg>
<div class="workflow-lead-row" aria-label="Several leads work in parallel; the second is shown in detail below">
<div class="workflow-lead-mini"><img src="/icons/doodles/workflow-lead.svg" width="38" height="38" alt=""><strong>Lead 1</strong></div>
<div class="workflow-lead-mini workflow-lead-selected"><img src="/icons/doodles/workflow-lead.svg" width="38" height="38" alt=""><strong>Lead 2</strong><span>Shown below</span></div>
<div class="workflow-lead-mini"><img src="/icons/doodles/workflow-lead.svg" width="38" height="38" alt=""><strong>More leads</strong></div>
</div>
<p class="workflow-lead-brief">Each lead plans and allocates the work, runs a general review and selects specialist reviewers for the risks in that change.</p>
<svg class="workflow-arrow" aria-hidden="true" focusable="false" viewBox="0 0 42 34"><path d="M20 3Q16 14 21 29M11 20Q16 25 21 30L30 20"></path></svg>
<div class="workflow-workers"><svg class="workflow-ink" aria-hidden="true" focusable="false" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="M12 11C70 7 150 13 214 8S292 9 309 12C313 50 306 96 311 134S310 178 307 189C240 194 176 186 118 191S38 187 10 190C6 150 13 108 9 70S9 26 13 8"></path><path class="pen-b" d="M9 13C62 9 120 8 182 12S280 6 311 10C308 48 313 88 308 128S313 172 310 192C250 187 190 193 130 189S50 194 12 188C14 146 7 110 11 74S7 30 10 9"></path></svg>
<strong>Implementers</strong>
<p>One or more in parallel, as needed.</p>
<div class="workflow-worker-row" aria-label="An expandable team of implementers">
<div class="workflow-worker"><img src="/icons/doodles/workflow-implementers.svg" width="38" height="38" alt=""><span>Agent 1</span></div>
<div class="workflow-worker"><img src="/icons/doodles/workflow-implementers.svg" width="38" height="38" alt=""><span>Agent 2</span></div>
<div class="workflow-worker workflow-worker-more"><b aria-hidden="true">+</b><span>More if needed</span></div>
</div>
<p>Write the code and tests. A data curator fixes place facts.</p>
</div>
<div class="workflow-parallel-label">In parallel</div>
<svg class="workflow-fork" aria-hidden="true" focusable="false" viewBox="0 0 540 44" preserveAspectRatio="none"><path d="M270 2Q267 13 270 17M270 17Q192 22 117 20Q112 20 112 29V39M270 17Q336 19 383 20Q385 20 385 28V39M104 31l8 8 8-8M377 31l8 8 8-8"></path></svg>
<svg class="workflow-arrow workflow-fork-mobile" aria-hidden="true" focusable="false" viewBox="0 0 42 34"><path d="M20 3Q16 14 21 29M11 20Q16 25 21 30L30 20"></path></svg>
<div class="workflow-parallel">
<div class="workflow-preview-lane">
<div class="workflow-card workflow-draft"><svg class="workflow-ink" aria-hidden="true" focusable="false" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="M9 13C62 9 120 8 182 12S280 6 311 10C308 48 313 88 308 128S313 172 310 192C250 187 190 193 130 189S50 194 12 188C14 146 7 110 11 74S7 30 10 9"></path><path class="pen-b" d="M14 9C90 13 140 6 206 10S288 12 307 8C312 40 307 92 312 126S306 176 311 188C262 193 204 187 146 192S60 188 9 192C11 158 7 112 12 78S12 34 8 11"></path></svg><img src="/icons/doodles/workflow-draft.svg" alt="" width="52" height="52"><div><strong>Draft pull request (early)</strong><p>An implementer pushes a draft PR early, just to give me a live preview.</p></div></div>
<svg class="workflow-arrow" aria-hidden="true" focusable="false" viewBox="0 0 42 34"><path d="M20 3Q16 14 21 29M11 20Q16 25 21 30L30 20"></path></svg>
<div class="workflow-card workflow-preview"><svg class="workflow-ink" aria-hidden="true" focusable="false" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="M12 11C70 7 150 13 214 8S292 9 309 12C313 50 306 96 311 134S310 178 307 189C240 194 176 186 118 191S38 187 10 190C6 150 13 108 9 70S9 26 13 8"></path><path class="pen-b" d="M9 13C62 9 120 8 182 12S280 6 311 10C308 48 313 88 308 128S313 172 310 192C250 187 190 193 130 189S50 194 12 188C14 146 7 110 11 74S7 30 10 9"></path></svg><img src="/icons/doodles/workflow-me.svg" alt="" width="52" height="52"><div><strong>My preview review</strong><p>I test the preview on my phone while the specialist reviews run. My feedback goes back to the coordinator, then through the lead to the implementers.</p></div></div>
</div>
<div class="workflow-team"><svg class="workflow-ink" aria-hidden="true" focusable="false" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="M14 9C90 13 140 6 206 10S288 12 307 8C312 40 307 92 312 126S306 176 311 188C262 193 204 187 146 192S60 188 9 192C11 158 7 112 12 78S12 34 8 11"></path><path class="pen-b" d="M12 11C70 7 150 13 214 8S292 9 309 12C313 50 306 96 311 134S310 178 307 189C240 194 176 186 118 191S38 187 10 190C6 150 13 108 9 70S9 26 13 8"></path></svg>
<div class="workflow-review-heading"><img src="/icons/doodles/workflow-reviewers.svg" alt="" width="40" height="40"><strong>Reviewers</strong></div>
<p class="workflow-review-copy">Review the implementation directly, without a draft PR. Give feedback directly to implementers, but never edit.</p>
<div class="workflow-general-review"><strong>General reviewer</strong><span>Always runs</span></div>
<svg class="workflow-arrow workflow-review-handoff" aria-hidden="true" focusable="false" viewBox="0 0 42 34"><path d="M20 3Q16 14 21 29M11 20Q16 25 21 30L30 20"></path></svg>
<div class="workflow-specialist-heading"><strong>Specialist reviewers</strong><span>The lead selects these based on risk.</span></div>
<div class="workflow-chips"><span>accessibility</span><span>design</span><span>design system</span><span>user experience</span><span>performance</span><span>offline</span><span>security</span><span>history facts</span><span>search engines</span><span>screenshots</span><span>transitions</span><span>works without JavaScript</span></div>
</div>
</div>
<div class="workflow-parallel-label workflow-completion-label">When I’m happy and the reviews are complete</div>
<svg class="workflow-fork workflow-join" aria-hidden="true" focusable="false" viewBox="0 0 540 44" preserveAspectRatio="none"><path d="M112 2V11Q111 21 130 21Q195 21 270 24M385 2V11Q386 21 366 21Q320 21 270 24M270 24Q269 31 270 39M262 31l8 8 8-8"></path></svg>
<svg class="workflow-arrow workflow-fork-mobile" aria-hidden="true" focusable="false" viewBox="0 0 42 34"><path d="M20 3Q16 14 21 29M11 20Q16 25 21 30L30 20"></path></svg>
<div class="workflow-card workflow-ready"><svg class="workflow-ink" aria-hidden="true" focusable="false" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="M12 11C70 7 150 13 214 8S292 9 309 12C313 50 306 96 311 134S310 178 307 189C240 194 176 186 118 191S38 187 10 190C6 150 13 108 9 70S9 26 13 8"></path><path class="pen-b" d="M9 13C62 9 120 8 182 12S280 6 311 10C308 48 313 88 308 128S313 172 310 192C250 187 190 193 130 189S50 194 12 188C14 146 7 110 11 74S7 30 10 9"></path></svg><img src="/icons/doodles/workflow-draft.svg" alt="" width="52" height="52"><div><strong>Mark PR as ready</strong><p>I approve the preview and mark the draft pull request ready.</p></div></div>
<svg class="workflow-arrow" aria-hidden="true" focusable="false" viewBox="0 0 42 34"><path d="M20 3Q16 14 21 29M11 20Q16 25 21 30L30 20"></path></svg>
<div class="workflow-card workflow-ci"><svg class="workflow-ink" aria-hidden="true" focusable="false" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="M12 11C70 7 150 13 214 8S292 9 309 12C313 50 306 96 311 134S310 178 307 189C240 194 176 186 118 191S38 187 10 190C6 150 13 108 9 70S9 26 13 8"></path><path class="pen-b" d="M9 13C62 9 120 8 182 12S280 6 311 10C308 48 313 88 308 128S313 172 310 192C250 187 190 193 130 189S50 194 12 188C14 146 7 110 11 74S7 30 10 9"></path></svg><img src="/icons/doodles/workflow-ci.svg" alt="" width="52" height="52"><div><strong>Full CI and visual snapshots</strong><p>Run the tests and capture before-and-after snapshots to highlight visual changes.</p></div></div>
<svg class="workflow-arrow" aria-hidden="true" focusable="false" viewBox="0 0 42 34"><path d="M20 3Q16 14 21 29M11 20Q16 25 21 30L30 20"></path></svg>
<div class="workflow-card workflow-merge"><svg class="workflow-ink" aria-hidden="true" focusable="false" viewBox="0 0 320 200" preserveAspectRatio="none"><path class="pen-a" d="M12 11C70 7 150 13 214 8S292 9 309 12C313 50 306 96 311 134S310 178 307 189C240 194 176 186 118 191S38 187 10 190C6 150 13 108 9 70S9 26 13 8"></path><path class="pen-b" d="M9 13C62 9 120 8 182 12S280 6 311 10C308 48 313 88 308 128S313 172 310 192C250 187 190 193 130 189S50 194 12 188C14 146 7 110 11 74S7 30 10 9"></path></svg><img src="/icons/doodles/workflow-merge.svg" alt="" width="52" height="52"><div><strong>Review diffs and merge</strong><p>I check the visual changes and manually merge only when the checks are green.</p></div></div>
<figcaption>From the idea to the merge</figcaption>
</figure>

I don't rely on an implementer to judge its own work. A general reviewer checks every change, and the lead picks specialist reviewers according to the risks involved. They feed findings directly back to the implementers. The rules live in the [public GitHub repository](https://github.com/simonmcmanus/epping-forest-finds), so every agent reads the same ones.

We tried keeping visual snapshots of every screen state, but the overhead grew quickly as the app changed. The visual diffs are useful because they let me focus on what has changed before merging, rather than checking every screen again.

### Handover between Claude and ChatGPT <img class="post-subtitle-doodle" src="/icons/doodles/post-sub-handoff.svg" alt="" width="40" height="40">

Much like working with people, I try to pick the best agent for the job. I've found ChatGPT better at generating images and validating visual changes, while Claude Code has my full reviewer setup for technical reviews. The two often pick up different parts of the same job and pass it between them.

For the new 3D map, ChatGPT researched the buildings. It then generated the 3D models and pushed them to a branch. Claude picked the branch up and built them into the app. ChatGPT then checked that work, proposed how to make it better, and often applied the fixes itself.

The branch and the specs are the handover point. Both tools can see what has changed and check each other's work without having to pass the entire conversation across.

## <img class="post-title-doodle" src="/icons/doodles/post-trust.svg" alt="" width="52" height="52"> Growing trust

At the start I checked everything myself. I looked at screenshots and tested each change by hand before I was willing to let it go.

That changed over time. I asked the coordinator to check that it had understood what I wanted, then let it get on with the work. I became so confident in the review setup that I expected the results to be of a high standard by the time I saw them. My feedback was increasingly subjective rather than objective: about what felt right for the app, rather than what was broken. I'm now comfortable letting the agents merge low-risk changes without my involvement. For changes that need my input, the workflow above gives me a final review before merging.

When it came to going live, my son was ill and I couldn't get out for one last walk in the forest. But the things I'd learnt on all those earlier walks were already captured in the specs. I was confident enough in the work the agents had done with that context to go live without my final walk.

The more relevant context the agents had, the more useful they became. By the end they were suggesting genuinely valuable features I hadn't thought of, because they had developed a solid understanding of what we were trying to achieve.

The way we work as engineers seems to have changed more in 2026 than in any other year of my career. Yet we still need to design, test and maintain software well. Even the team structure is familiar, and the lessons I've learnt from leading engineers still apply: give them problems rather than solutions, provide context, set clear constraints and trust them to work out the rest. Those principles worked remarkably well with agents too.

Good engineering matters more than ever.



Next time you walk in Epping Forest, take it with you.

<p class="try-it"><a href="https://www.eppingforestfinds.uk/places/">Open Epping Forest Finds</a></p>

Then tell me what is wrong or missing. You can find me on [Bluesky](https://bsky.app/profile/simonmcmanus.com).
