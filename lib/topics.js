// The handful of subjects that join notes, links, posts and talks. _data/topics.json says which tags
// count towards each one, and which notes belong to it, because notes have no tags of their own.
// A post goes by its tags, unless it is listed there because they get it wrong. A link in leaveOut
// is never on a topic.
const { topics, notes, posts, leaveOut, talks } = require('../_data/topics.json')

const byKey = new Map(topics.map((topic) => [topic.key, topic]))
const holds = (tag, word) => `-${tag}-`.includes(`-${word}-`)

const covers = ({ key, tags, words, not = [] }, tag) =>
    tag === key || tags.includes(tag) || (!not.includes(tag) && words.some((word) => holds(tag, word)))

// In the order of the tags, so that the first is what the thing is mostly about.
const topicsOfTags = (tags) => [...new Set(tags.flatMap((tag) => topics.filter((topic) => covers(topic, tag)).map((topic) => topic.key)))]

const topicsOfLink = (url, tags) => (leaveOut.includes(url) ? [] : topicsOfTags(tags))
const topicsOfPost = (slug, tags) => posts[slug] || topicsOfTags(tags)

// A note that isn't listed yet goes by the words in its title.
const topicsOfNote = (slug) => notes[slug] || topics.filter((topic) => [topic.key, ...topic.tags, ...topic.words].some((word) => holds(slug, word))).map((topic) => topic.key)

// "Leading teams" in the middle of a sentence, and "AI" as it is.
const inSentence = (name) => (/^[A-Z]{2}/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1))

// How alike two things are, by the words they share. A rare word counts for more than a common one.
const STOP = new Set('about after also because been before being between could does doing from have here into just like make more most much need only other over should some such than that their them then there these they this those through very want were what when where which while will with would your'.split(' '))
const wordsOf = (text) => new Set((text.toLowerCase().match(/[a-z][a-z0-9]{3,}/g) || []).filter((word) => !STOP.has(word)).map((word) => word.replace(/s$/, '')))

function likeness(items) {
    const words = new Map(items.map((item) => [item, wordsOf(`${item.title} ${item.summary} ${item.text || ''} ${item.tags.join(' ')}`)]))
    const seen = new Map()
    words.forEach((set) => set.forEach((word) => seen.set(word, (seen.get(word) || 0) + 1)))
    const weight = (word) => Math.log(items.length / seen.get(word))
    const size = (set) => Math.sqrt([...set].reduce((sum, word) => sum + weight(word) ** 2, 0)) || 1
    const sizes = new Map([...words].map(([item, set]) => [item, size(set)]))
    return (a, b) => {
        const shared = [...words.get(a)].filter((word) => words.get(b).has(word))
        return shared.reduce((sum, word) => sum + weight(word) ** 2, 0) / (sizes.get(a) * sizes.get(b))
    }
}

module.exports = { byKey, inSentence, likeness, talks, topics, topicsOfLink, topicsOfNote, topicsOfPost, topicsOfTags }
