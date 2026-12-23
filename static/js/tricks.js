// One trick per icon, played as the sun or moon reaches it: [transform, when].
// "note2" and so on are the second trick, for every other icon of that kind. "postBig" and so on
// are for the large drawings beside a year.
export const TRICKS = {
    note: [['translate(0, -40%) rotate(-24deg) scale(1.7)', .18], ['translate(30%,-24%) rotate(14deg) scale(1.7)', .34], ['translate(48%,-38%) rotate(-16deg) scale(1.7)', .5], ['translate(74%,-22%) rotate(16deg) scale(1.7)', .68], ['translate(0, -14%) rotate(-6deg) scale(1.2)', .86]],
    note2: [['translate(0, -70%) rotate(190deg) scale(1.6)', .4], ['translate(0, -34%) rotate(372deg) scale(1.6)', .66], ['translate(0, 0) rotate(352deg) scale(.86,1.1)', .84], ['rotate(360deg)', 1]],
    link: [['scale(1.7,.75)', .16], ['scale(.7,1.65) rotate(12deg)', .34], ['scale(1.75,1.1) rotate(-14deg)', .52], ['scale(1.35) rotate(10deg)', .7], ['scale(1.12) rotate(-5deg)', .86]],
    link2: [['rotate(-60deg) scale(1.5)', .2], ['rotate(330deg) scale(1.7)', .6], ['rotate(375deg) scale(1.2)', .8], ['rotate(360deg)', 1]],
    post: [['perspective(300px) translateY(-46%) rotateY(180deg) scale(1.6)', .38], ['perspective(300px) translateY(-46%) rotateY(360deg) scale(1.6)', .7], ['perspective(300px) translateY(0) rotateY(360deg) scale(1.1,.86)', .86], ['perspective(300px) rotateY(360deg)', 1]],
    post2: [['translate(-34%,-50%) rotate(-26deg) scale(1.5)', .24], ['translate(38%,-34%) rotate(22deg) scale(1.55)', .46], ['translate(-22%,-16%) rotate(-14deg) scale(1.4)', .66], ['translate(10%,-4%) rotate(6deg) scale(1.15)', .84]],
    number: [['translateY(-60%) rotate(-14deg) scale(1.5)', .25], ['translateY(6%) scale(1.5,.8)', .45], ['translateY(-24%) rotate(10deg) scale(1.3)', .65], ['translateY(0) scale(1.1,.92)', .85]],
    bullet: [['translateY(20%) scale(1.3,.6)', .16], ['translateY(-90%) scale(1.15,1.35)', .42], ['translateY(8%) scale(1.5,.8)', .66], ['translateY(-16%) scale(1.05)', .84]],
    postBig: [['translateY(-6%) rotate(-7deg)', .25], ['translateY(-3%) rotate(6deg) scale(1.06)', .5], ['translateY(0) rotate(-3deg)', .75]],
    linkBig: [['scale(1.08,.94)', .2], ['scale(.95,1.08) rotate(5deg)', .45], ['scale(1.05) rotate(-4deg)', .7]],
    talkBig: [['rotate(-9deg) scale(1.05)', .2], ['rotate(6deg) scale(1.08)', .45], ['rotate(-5deg) scale(1.04)', .7]],
    talk: [['rotate(-34deg) scale(1.8)', .16], ['rotate(-20deg) scale(1.95)', .28], ['rotate(-36deg) scale(1.8)', .4], ['rotate(-20deg) scale(1.95)', .52], ['rotate(-34deg) scale(1.75)', .64], ['rotate(8deg) scale(1.15)', .84]],
    robot: [['translateY(6%) scale(1.08,.88)', .12], ['translateY(-22%) rotate(-10deg)', .3], ['translateY(0) scale(1.08,.9)', .46], ['translateY(-14%) rotate(10deg)', .62], ['translateY(0) scale(1.05,.94)', .78], ['rotate(-3deg)', .9]],
    sketchbook: [['perspective(500px) rotateX(50deg) scale(1.05)', .2], ['perspective(500px) rotateX(-30deg) translateY(-12%) scale(1.12)', .45], ['perspective(500px) rotateX(16deg)', .7], ['perspective(500px) rotateX(-6deg)', .86]],
    blocks: [['skewX(-16deg)', .14], ['skewX(15deg)', .3], ['skewX(-11deg)', .46], ['translateY(-12%) skewX(4deg)', .62], ['translateY(0) scale(1.08,.88)', .78], ['scale(.98,1.04)', .9]],
    compass: [['rotate(-40deg) scale(1.05)', .14], ['rotate(500deg) scale(1.12)', .6], ['rotate(690deg)', .78], ['rotate(730deg)', .9], ['rotate(720deg)', 1]],
    bookmarks: [['translateX(-9%) skewX(9deg)', .14], ['translateX(9%) skewX(-10deg)', .28], ['translateX(-8%) skewX(8deg)', .42], ['translateY(-10%) scale(.94,1.12)', .6], ['scale(1.1,.86)', .78], ['scale(.98,1.03)', .9]],
    stage: [['rotate(-17deg)', .2], ['rotate(14deg)', .42], ['rotate(-9deg)', .62], ['rotate(5deg)', .8]],
    phone: [['translate(-8%,6%) rotate(8deg)', .12], ['translate(26%,-34%) rotate(16deg) scale(.86)', .36], ['translate(48%,-12%) rotate(-8deg) scale(.8)', .56], ['translate(14%,-22%) rotate(-12deg) scale(.95)', .76], ['translate(0, 3%) rotate(3deg)', .92]],
};

// What an icon throws off as it is hit: a scribble, sparks, flying lines, sound waves.
export const SPARKS = {
    note: ['M66 104C74 92 80 112 87 100S99 90 104 102 114 100 118 94'],
    link: ['M60 22V6', 'M88 32L99 20', 'M98 60H115', 'M88 88L99 100', 'M60 98V114', 'M32 88L21 100', 'M22 60H5', 'M32 32L21 20'],
    post: ['M98 40H116', 'M100 58H120', 'M98 76H112', 'M22 40H4', 'M20 58H0', 'M22 76H8'],
    talk: ['M92 34C104 48 104 70 92 84', 'M104 24C122 46 122 74 104 96', 'M28 34C16 48 16 70 28 84', 'M16 24C-2 46 -2 74 16 96'],
};
