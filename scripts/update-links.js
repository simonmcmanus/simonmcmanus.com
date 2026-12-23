var superagent = require("superagent");
var fs = require("fs");
var moment = require("moment");
var urlSafe = require("../lib/url-safe");
var url = require("url");

var Encoder = require("node-html-encoder").Encoder;
var encoder = new Encoder("entity");
var urlFormat = "YYYY-MM-DD";

superagent
    .get("https://simonmcmanus.netlify.app/.netlify/functions/list-links")
    .set('Accept', 'application/json')
    .timeout(20000)
    .retry(3)
    .end(function(error, data) {

        // The copy in the repo is old, so building without the live links would take newer ones off the site.
        // Stopping the build leaves the published site as it is.
        if (error || !Array.isArray(data.body) || !data.body.length) {
            console.error("Could not fetch the links:", error ? error.message : typeof data.body);
            process.exit(1);
        }

        var links = data.body
            .filter(link => {
                return link && link.title && link.url;
            })
            .map(link => {
                const tags = link.tags ? link.tags.split(",") : [];
                link.tags = tags;
                
                if (link.created) {
                    link.date = link.created.substring(0, 10) || new Date();
                }
                return link;
            });
        fs.writeFile(
            __dirname + "/../_data/links.json",
            JSON.stringify(links, null, 4),
            function(e, d) {
                if (e) throw e;
                console.log(console.log("Fetching latest links..."));
                console.log(console.log("  ok"));
            }
        );
    });