const { cardFor } = require('../../../lib/cards')

const talksHead = ({ page }) => cardFor(page.url, {
    theme: 'talk',
    heading: 'Talks',
    above: 'Videos and slides',
    below: 'Simon McManus',
    icon: 'stage',
    alt: 'Talks by Simon McManus, with a drawing of a stage',
})

module.exports = { talksHead }
