---
date: 2026-12-24
title: "Building Epping Forest Finds"
summary: "An offline map of Epping Forest's trees, paths, pubs, history and cows. What it does, where the data comes from and how it is built."
image: /pictures/epping-forest-finds/share.jpg
tags: ["epping-forest", "pwa", "offline", "maps", "claude", "javascript", "simonmcmanus", "post"]
---

[Epping Forest Finds](https://www.eppingforestfinds.uk/) is a free map of Epping Forest that works with no signal. Open it on your phone and it shows what is around you: veteran trees, paths, pubs, cafés, plaques, stories and the cows.

> **Draft note for Simon:** a few lines here on why you built it. What happened on a walk, or what you wanted and could not find?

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

<div style="display:flex;gap:12px;align-items:flex-start">
<img src="/pictures/epping-forest-finds/walks.webp" alt="The walks list, with every route drawn on a map of the forest" width="600" height="1299" style="flex:1;min-width:0;height:auto">
<img src="/pictures/epping-forest-finds/walk.webp" alt="A walk called A royal hunting forest: five numbered stops, 2.4 kilometres, about 28 minutes" width="600" height="1299" style="flex:1;min-width:0;height:auto">
</div>

> **Draft note for Simon:** your favourite walk or tree goes well here.

## Where the data comes from

Almost everything on the map comes from data that other people have collected and published.

* **Veteran trees:** the Epping Forest Veteran Tree Register, provided by the City of London. It holds 24,906 trees, with species, girth, form and tag number.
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

## How it is built

The code is [public on GitHub](https://github.com/simonmcmanus/epping-forest-finds), and most of it is written by [Claude Code](https://claude.com/claude-code) agents, working as a small team:

1. A lead agent plans a batch of work.
2. Implementer agents write the code and the tests. A separate agent handles corrections to place data.
3. Reviewer agents, who can read but not edit, check the result. There are reviewers for accessibility, design, user experience, performance, offline behaviour, history facts and more.
4. The work arrives as a draft pull request with a preview on Netlify, which I can try on my phone before it goes in.

The rules live in the repository, so every agent reads the same ones. Tests check what a person would see, not how the code is written, and screens have screenshot tests on both mobile and desktop.

There is a [design system](https://www.eppingforestfinds.uk/design-system/) too. New screens are built from its colours, spacing and components, and a test stops new one-off values creeping in.

<img src="/pictures/epping-forest-finds/design-system.webp" alt="The design system page, showing the spacing scale and a list of shared components" width="1320" height="825">

> **Draft note for Simon:** what has worked about building this way, and what has not? This is the part other engineers will want.

*****

If you walk in Epping Forest, [have a look](https://www.eppingforestfinds.uk/) and tell me what is wrong or missing. You can find me on [Bluesky](https://bsky.app/profile/simonmcmanus.com).
