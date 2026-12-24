---
date: 2026-12-24
title: "Building Epping Forest Finds"
summary: "An offline map of Epping Forest's trees, paths, pubs, history and cows. What it does, where the data comes from and how it is built."
image: /pictures/epping-forest-finds/share.jpg
tags: ["epping-forest", "pwa", "offline", "maps", "claude", "ai", "javascript", "simonmcmanus", "post"]
---

I was going for a walk in Epping Forest, looking for the cows. We kept losing the signal, so we could not find them. Then we got talking about the numbered tags on the trees, what they meant, and whether I could get hold of the data.

I asked the City of London for it, and once I had it I started putting this together: the cows and the trees on one map that still works deep in the forest. The result is [Epping Forest Finds](https://www.eppingforestfinds.uk/), a free map that shows what is around you: veteran trees, paths, pubs, cafés, plaques, stories and, when there is signal, the cows.

This project has been about me learning how to build software with AI. At the start I was not sure AI could handle a complex application, or how well it would manage it. This has shown me that it can be done.

<div style="display:flex;gap:12px;align-items:flex-start">
<img src="/pictures/epping-forest-finds/nearby.webp" alt="The Nearby screen on a phone: a map with a walking radius around the reader, and a list starting with an English oak 59 metres away" width="600" height="1299" style="flex:1;min-width:0;height:auto">
<img src="/pictures/epping-forest-finds/nearby-dark.webp" alt="The same Nearby screen in dark mode" width="600" height="1299" style="flex:1;min-width:0;height:auto">
</div>

## What it does

**Nearby** lists the closest things to you, with the distance, the walking time and an arrow pointing the way. You choose what goes on the map: nature, food, transport, history, stories and events.

Tap a tree and you get its species, its tag number, whether it is alive or dead and a route to it. The tag number matters: many of the veteran trees carry a small numbered tag, so you can stand in front of one and look it up.

<div style="display:flex;gap:12px;align-items:flex-start">
<img src="/pictures/epping-forest-finds/tree.webp" alt="A veteran English oak with tag number 11383, with a dashed route to it on the map" width="600" height="1299" style="flex:1;min-width:0;height:auto">
<img src="/pictures/epping-forest-finds/search.webp" alt="Searching for pond, with matching places listed by distance" width="600" height="1299" style="flex:1;min-width:0;height:auto">
</div>

The forest is long and thin, with towns all down both sides, so each town has its own page: a bit of its story, and what you can find there.

<img src="/pictures/epping-forest-finds/desktop-places.webp" alt="A map of the towns around Epping Forest, from Epping in the north to Leytonstone in the south" width="1320" height="825">

<img src="/pictures/epping-forest-finds/desktop-town.webp" alt="Loughton's page: its border on the map, counts of trees, pubs, shops and history sites, and the story of how it fought for the forest" width="1320" height="825">

There is also live information when you do have signal. Some of the longhorn cattle grazing the forest wear GPS collars, so you can see where they are. Bus and train departures show at stops.

## Walks, in beta

I am trying out walks with a small group. Each one has a route and a handful of stops, and tells you something at each. Some have coins to collect along the way.

Part of the point of the coins and badges is to get children out, walking around the forest and playing. Yes, they are using a phone, but they are outside and looking around to see what is in nature, even if they glance down at a screen now and then.

<div style="display:flex;gap:12px;align-items:flex-start">
<img src="/pictures/epping-forest-finds/walks.webp" alt="The walks list, with every route drawn on a map of the forest" width="600" height="1299" style="flex:1;min-width:0;height:auto">
<img src="/pictures/epping-forest-finds/walk.webp" alt="A walk called A royal hunting forest: five numbered stops, 2.4 kilometres, about 28 minutes" width="600" height="1299" style="flex:1;min-width:0;height:auto">
</div>

> **Draft note for Simon:** your favourite walk or tree goes well here.

## Where the data comes from

Almost everything on the map comes from data that other people have collected and published.

* **Veteran trees:** the Epping Forest Veteran Tree Register, provided by the City of London when I asked for it. It holds 24,906 trees, with species, girth, form and tag number.
* **Street, park and protected trees:** in Chingford, Woodford, Wanstead and Leytonstone, from the Greater London Authority's [public realm trees](https://data.london.gov.uk/dataset/london-public-realm-trees-2r45m) (with Greenspace Information for Greater London) and the London Borough of Waltham Forest's tree preservation orders from [Planning Data](https://www.planning.data.gov.uk/dataset/tree). Both are under the Open Government Licence.
* **Paths, roads, water, pubs, car parks and transport:** [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under the Open Database Licence.
* **Forest boundary and buffer land:** the City of London's public mapping service.
* **Town borders:** OpenStreetMap, and Office for National Statistics ward boundaries (Open Government Licence).
* **Stories, folklore and plaques:** more than 150 entries, each linked to its sources, such as Loughton Town Council, Visit Epping Forest and the Epping Forest Heritage Trust.
* **Cows:** the open data feed from [Nofence](https://www.nofence.no/), who make the collars.
* **Departures:** Transport for London.

Public data has mistakes in it. A tree has fallen, a café has closed, a gate has moved. There is a button in the app to report what is wrong, and corrections are recorded with their source so that the next data refresh does not undo them.

Epping Forest Finds is not associated with the City of London.

## How it is set up

The app is plain HTML, CSS and JavaScript. No framework and no bundler.

There are no map tiles. The map is drawn on a canvas, in the browser, from data files of paths, roads, water, buildings and boundaries. A service worker saves the app and its data to your phone, so after the first visit the map works with no signal at all, which is useful in a forest.

It is hosted on [Netlify](https://www.netlify.com/). A few small functions fetch the cows and the departures, and take reports. Their answers are cached for a short while, so Nofence sees about one request a minute however many people are looking at the cows.

The pages for places, towns and categories are generated when the site is built, so they can be read without JavaScript and found by search engines.

The same files are also wrapped with [Capacitor](https://capacitorjs.com/) for iOS and Android apps, which are not in the stores yet.

Alongside the map there is the [Epping Forest Ledger](https://www.eppingforestfinds.uk/reports/), a weekly round-up of what is happening around the forest, researched by Claude from public sources.

## How I work with it

The code is [public on GitHub](https://github.com/simonmcmanus/epping-forest-finds), and most of it is written by [Claude Code](https://claude.com/claude-code). Lately I have been using its projects heavily. I talk to a coordinator, mostly by voice, explaining what I want and describing what I see. It passes the work on, and I mostly only look at my phone, to test. I have barely touched a laptop.

## The team

I hand work to the coordinator. The coordinator hands each piece to a lead, and the lead has a team of implementers, with reviewers around them.

<figure style="margin-inline:0;text-align:center;font-size:16px;line-height:1.4;display:flex;flex-direction:column;gap:8px">
<div style="border:2px solid currentColor;border-radius:14px;padding:10px 14px"><strong>Me</strong><br>Say what I want, often by voice. Test on my phone.</div>
<div aria-hidden="true" style="font-size:24px;line-height:1">↓</div>
<div style="border:2px solid currentColor;border-radius:14px;padding:10px 14px"><strong>Coordinator</strong><br>One chat for the whole project. Splits the work into threads.</div>
<div aria-hidden="true" style="font-size:24px;line-height:1">↓</div>
<div style="border:2px solid currentColor;border-radius:14px;padding:10px 14px"><strong>Lead</strong><br>One in each thread, with several threads at once. Plans the work and checks it.</div>
<div aria-hidden="true" style="font-size:24px;line-height:1">↓</div>
<div style="border:2px dashed currentColor;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px">
<div><strong>Reviewers</strong>, who read but never edit</div>
<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center"><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">general</span><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">accessibility</span><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">design</span><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">user experience</span><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">performance</span><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">offline</span></div>
<div style="border:2px solid currentColor;border-radius:14px;padding:10px 14px"><strong>Implementers</strong><br>Write the code and tests. A data curator fixes place facts.</div>
<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center"><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">security</span><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">history facts</span><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">search engines</span><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">screenshots</span><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">transitions</span><span style="border:1px solid currentColor;border-radius:999px;padding:2px 10px">works without JavaScript</span></div>
</div>
<div aria-hidden="true" style="font-size:24px;line-height:1">↓</div>
<div style="border:2px solid currentColor;border-radius:14px;padding:10px 14px"><strong>Draft pull request</strong><br>With a preview I can open. My feedback goes back to the coordinator.</div>
<figcaption style="font-size:15px">Who hands work to whom</figcaption>
</figure>

The lead picks the reviewers each change needs, and a general reviewer looks at every one. The rules live in the repository, so every agent reads the same ones.

There is a [design system](https://www.eppingforestfinds.uk/design-system/) too. New screens are built from its colours, spacing and components, and a test stops new one-off values creeping in.

<img src="/pictures/epping-forest-finds/design-system.webp" alt="The design system page, showing the spacing scale and a list of shared components" width="1320" height="825">

## Specs stop it breaking

My requirements keep changing. What stopped the app constantly breaking as they did was working from specs.

The repository has a written spec for each part of the app: what it does, how the data loads, how the map is drawn and so on. A change to how the app behaves updates the matching spec at the same time, and reviewers check the work against it. Tests then check what a person would see, not how the code is written, and screens have screenshot tests on both mobile and desktop.

> **Draft note for Simon:** what has not worked about building this way? This is the part other engineers will want.

*****

If you walk in Epping Forest, [have a look](https://www.eppingforestfinds.uk/) and tell me what is wrong or missing. You can find me on [Bluesky](https://bsky.app/profile/simonmcmanus.com).
