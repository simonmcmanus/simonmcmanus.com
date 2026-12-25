// A page names its mapper in front matter: mappers: ["home"]. The mapper returns Sizlate selectors.
// Names ending in Head return the title, description and so on for the layout's <head>.
module.exports = {
    ...require('./home'),
    ...require('./notes'),
    ...require('./blog'),
    ...require('./links'),
    ...require('./about'),
    ...require('./talks'),
}
