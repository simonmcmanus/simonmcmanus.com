const fs = require('fs')
const { render } = require('eleventy-sizlate')
const { hills } = require('./mappers/drawings')
const mappers = require('./mappers')

const template = fs.readFileSync('./_includes/layouts/layout.html', 'utf8')
const nav = fs.readFileSync('./_includes/parts/nav.html', 'utf8')

const SITE = 'https://simonmcmanus.com'
const absolute = (address) => new URL(address, SITE).href

class Layout {
    render(data) {
        // A page can work these out from its data: see the mappers.
        const page = { ...data, ...(data.head ? mappers[data.head](data) : {}) }
        const url = absolute(data.page.url)
        const title = page.title === 'Simon McManus' ? page.title : `${page.title} | Simon McManus`

        // timeline.js needs two files of its own. Naming them here saves waiting for them.
        const scripts = (page.scripts || []).flatMap((name) => (name === 'timeline' ? [name, 'tricks', 'scenery'] : name))

        // The footer has one set of hills, and only some pages have another.
        const hasHills = (n) => `${template}${data.content}`.includes(`data-hills="${n}"`)

        const layoutSelectors = {
            '#container': { innerHTML: data.content },
            title: { innerText: page.fullTitle || title },
            'meta[name="description"]': { content: page.description },
            'link[rel="canonical"]': { href: url },
            'meta[name="robots"]': page.hidden ? { content: 'noindex' } : false,
            'meta[property="og:title"]': { content: page.fullTitle || page.title },
            'meta[property="og:description"]': { content: page.description },
            'meta[property="og:url"]': { content: url },
            'meta[property="og:type"]': { content: page.ogType || 'website' },
            'meta[property="og:image"]': { content: absolute(page.image || '/simon-mcmanus.jpg') },
            'meta[property="og:image:width"]': page.image ? { content: page.imageWidth } : false,
            'meta[property="og:image:height"]': page.image ? { content: page.imageHeight } : false,
            'meta[property="og:image:alt"]': { content: page.imageAlt || 'Simon McManus' },
            'meta[name="twitter:card"]': { content: page.image ? 'summary_large_image' : 'summary' },
            'script[type="application/ld+json"]': page.structuredData || false,
            'link[rel="stylesheet"]': ['site', ...(page.styles || [])].map((name) => ({ href: `/css/${name}.css` })),
            // site.js starts these, once the page has slid in.
            'link[rel="modulepreload"]': scripts.length ? scripts.map((name) => ({ href: `/js/${name}.js` })) : false,
            body: { className: `page-${page.look || 'plain'}` },
            '.topbar': { innerHTML: nav },
            ...Object.fromEntries([2, 3, 4].filter(hasHills).map((n) => [`.hills[data-hills="${n}"]`, { innerHTML: hills(n) }])),
        }
        if (page.section) layoutSelectors[`.topbar nav a[href="${page.section}"]`] = { 'aria-current': 'page' }

        return render({ ...data, template }, layoutSelectors, mappers)
    }
}

module.exports = Layout
