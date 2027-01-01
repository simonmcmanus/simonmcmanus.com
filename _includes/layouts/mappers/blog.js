const { count, dayOf, describePost, isMe, opening, byYear } = require('../../../lib/catalogue')
const { cardFor } = require('../../../lib/cards')
const { doodle, frameVideos, jsonLd, moreOn, tagLink, turn, videoIn, wave } = require('./shared')

const SHOWN = 5
const UNDERLINES = ['M2 9C60 3 130 12 200 6S300 4 318 8', 'M2 6C70 12 120 2 190 8S290 11 318 5', 'M3 8C50 2 90 11 160 7S280 3 317 9']
const dayAndMonth = (date) => dayOf(date).replace(/ \d{4}$/, '')

function blog(data) {
    const items = data.collections.blog
    const posts = items.map(describePost)
    const latest = { ...posts[0], summary: posts[0].summary || opening(items[0].templateContent) }
    const art = new Map(data.years.map((year) => [year.year, year.art]))
    const row = (post) => ({ selectors: { a: { href: post.url, innerText: post.title }, span: { innerText: dayAndMonth(post.date) } } })
    return {
        '.hero-count': { innerText: `${posts.length} posts since 2007, on front-end engineering, leading teams, and whatever Facebook was doing at the time.` },
        '.latest-when span': { innerText: `Latest, ${dayOf(latest.date)}` },
        '.latest-when img': { src: doodle(latest.tags.includes('talks') ? 'talk' : 'post') },
        '.latest h2 a': { href: latest.url, innerText: latest.title },
        '.latest-summary': { innerText: latest.summary },
        '.entries .entry': byYear(posts).map(({ year, items: list }) => {
            const short = list.length <= SHOWN + 1 ? list : list.slice(0, SHOWN)
            const rest = list.slice(short.length)
            return {
                selectors: {
                    '.entry-icon': { 'data-icon': art.get(year) || 'post', selectors: { img: { src: doodle(art.get(year) || 'post') } } },
                    '.post-year': year,
                    '.more-posts': rest.length ? { selectors: { summary: { innerText: `Show ${rest.length} more from ${year}` }, li: rest.map(row) } } : false,
                    '.entry-icon + .post-year + .post-list li': short.map(row),
                },
            }
        }),
        '.wave:not(.ridge)': wave(3, 'sky'),
    }
}

const blogHead = ({ page }) => cardFor(page.url, {
    theme: 'blog',
    heading: 'Blog',
    above: 'Every post since 2007',
    below: 'Simon McManus',
    icon: 'sun',
    alt: 'Blog: every post by Simon McManus since 2007, with a drawing of a smiling sun',
})

// Splits a post at its headings, so that each part can sit on the timeline.
function partsOf(content) {
    let html = frameVideos(content).replace(/<(\/?)h1\b/g, '<$1h2')
    if (!/<h2\b/.test(html)) html = html.replace(/<(\/?)h[34]\b/g, '<$1h2')
    html = html
        .replace(/<img(?![^>]*\balt=)/g, '<img alt=""')
        .replace(/<(img|iframe)\b(?![^>]*\bloading=)/g, '<$1 loading="lazy"')
        .replace(/<(pre|table)\b/g, '<$1 tabindex="0"')
    const [first, ...rest] = html.split(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)
    const sections = []
    for (let i = 0; i < rest.length; i += 2) {
        sections.push({ heading: rest[i], text: rest[i].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim(), body: rest[i + 1] })
    }
    // A rule after the last heading marks a closing note to the reader.
    let ending = ''
    if (sections.length) {
        const last = sections[sections.length - 1]
        const [body, ...after] = last.body.split(/<hr[^>]*>/)
        if (after.length) { last.body = body; ending = after.join('') }
    }
    // Between sections the timeline does the job of a rule.
    sections.forEach((section) => { section.body = section.body.replace(/<hr[^>]*>\s*$/, '').trim() })
    return { opening: first.replace(/<hr[^>]*>\s*$/, ''), sections, ending }
}

const NUMBERED = 3
const htmlOr = (html) => (html ? { innerHTML: html } : false)

function post(data) {
    const parts = partsOf(data.content)
    const numbered = parts.sections.length >= NUMBERED
    const all = data.collections.blog
    const at = all.findIndex((item) => item.url === data.page.url)
    const beside = (item) => (item ? { href: item.url, selectors: { strong: { innerText: item.data.title } } } : false)
    const tags = describePost(all[at]).tags.filter((tag) => !isMe(tag))
    const date = data.page.date.toISOString().slice(0, 10)
    return {
        '.post-date time': { datetime: date, innerText: dayOf(date) },
        h1: { innerText: data.title },
        '.post-index': numbered ? { selectors: { li: parts.sections.map((section, i) => ({ selectors: { a: { href: `#part-${i + 1}`, innerText: section.text } } })) } } : false,
        '.post-opening': htmlOr(parts.opening.trim()),
        '.post-sections': parts.sections.length ? {
            selectors: {
                '.entry': parts.sections.map((section, i) => ({
                    id: `part-${i + 1}`,
                    selectors: {
                        b: String(i + 1),
                        '.entry-icon': numbered ? {} : false,
                        'h2 span': { innerHTML: section.heading },
                        '.under path': { d: turn(UNDERLINES, i) },
                        '.post-body': htmlOr(section.body),
                    },
                })),
            },
        } : false,
        '.post-ending': htmlOr(parts.ending.trim()),
        '.post-tags': tags.length ? { selectors: { li: tags.map((tag) => ({ selectors: { a: tagLink(tag) } })) } } : false,
        '.more-on': moreOn(data.page.url),
        '.previous': beside(all[at + 1]),
        '.next': beside(all[at - 1]),
    }
}

// A talk shows Simon giving it. Any other post gets the colours and the doodle of its year on the timeline.
function postCard({ collections, page, title, years, socialScreenshot }) {
    const { templateContent } = collections.blog.find((item) => item.url === page.url)
    const date = page.date.toISOString().slice(0, 10)
    const video = videoIn(templateContent)
    if (video) {
        return cardFor(page.url, {
            theme: 'talk',
            heading: title,
            above: `A talk at ${video.event}`,
            below: 'Simon McManus',
            talk: { cover: video.cover, ...video.speaker },
            pen: '#5a2d72',
            alt: `${title}. Simon McManus giving a talk at ${video.event}`,
        })
    }
    const band = years.find((year) => year.year <= date.slice(0, 4)) || years[years.length - 1]
    const icon = band.year === date.slice(0, 4) ? band.art : 'post'
    return cardFor(page.url, {
        theme: band.theme,
        heading: title,
        above: dayOf(date),
        below: 'Simon McManus',
        icon,
        ...(socialScreenshot ? { screenshot: socialScreenshot } : {}),
        alt: socialScreenshot ? `${title}. ${socialScreenshot.alt}` : `${title}, a post from ${dayOf(date)}`,
    })
}

function postHead(data) {
    const card = postCard(data)
    const hasCode = /class="language-/.test(data.content)
    const date = data.page.date.toISOString()
    const hasVideo = data.content.includes('video-card')
    const hasFan = data.content.includes('screen-fan')
    const article = data.content.slice(data.content.indexOf('<article'), data.content.indexOf('</article>'))
    const description = data.socialDescription || (data.summary && data.summary.length <= 160 ? data.summary : opening(data.summary || article.replace(/<b>\d+<\/b>/g, '')))
    return {
        description,
        ...card,
        ogType: 'article',
        styles: [...data.styles, ...(hasCode ? ['code'] : []), ...(hasVideo ? ['video'] : []), ...(hasFan ? ['fan'] : [])],
        scripts: [...data.scripts, ...(hasCode ? ['code'] : []), ...(hasVideo ? ['video'] : []), ...(hasFan ? ['fan'] : [])],
        structuredData: jsonLd({
            '@type': 'BlogPosting',
            headline: data.title,
            description,
            datePublished: date,
            image: `https://simonmcmanus.com${card.image}`,
            url: `https://simonmcmanus.com${data.page.url}`,
            author: { '@type': 'Person', name: 'Simon McManus', url: 'https://simonmcmanus.com/' },
        }),
    }
}

module.exports = { blog, blogHead, post, postHead }
