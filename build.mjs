// Builds index.html from data.js. Run after editing content: `node build.mjs`
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";
import { experienceMonths } from "./tools/experience.mjs";

const ctx = {};
vm.runInNewContext(readFileSync(new URL("./data.js", import.meta.url), "utf8") + "\nthis.d = portfolioData;", ctx);
const d = ctx.d;
const { basics, page } = d;

const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const range = (p) => p.replace(" – ", " to ");
const ext = (href, text, cls = "link") => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`;

const icon = (d, stroke) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"${stroke ? ' fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"' : ' fill="currentColor"'}/></svg>`;
const MAIL = icon("M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11Zm0 .5 9 6 9-6", true);
const GITHUB = icon("M12 .3a12 12 0 0 0-3.8 23.38c.6.12.82-.26.82-.57l-.01-2.04c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.21.69.82.57A12 12 0 0 0 12 .3");
const LINKEDIN = icon("M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z");
const SUN = icon("M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-14v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4", true);
const MOON = icon("M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z", true);

// ---------- sections: plain lists ----------
const title = (p) => p.title.replace(/ \(Hackathon Winner\)/, "");
const projects = d.projects.map((p, i) => `
      <li class="project" id="project-${i + 1}">
        <div>
          <h3>${esc(title(p))}</h3>
          <p class="muted">${esc(range(p.period))}, ${esc(p.kind)}${/Hackathon Winner/.test(p.title) ? ", 1st place" : ""}, ${esc(p.association)}</p>
          <p>${esc(p.description)}</p>
          <p class="muted">Built with ${esc(p.skills.join(", "))}.</p>
          <p>${ext(p.repo, "Source code")}${p.demo ? " " + ext(p.demo, "Live demo") : ""}</p>
        </div>
        <video src="${esc(p.image)}.mp4" poster="${esc(p.image)}.jpg" muted loop playsinline preload="none" tabindex="0" aria-label="Screen recording of ${esc(title(p))}. Press Enter to pause or play."></video>
      </li>`).join("");
const jobs = d.experience.map((e) => `
      <li>
        <h3>${esc(e.title)}, ${esc(e.company)}</h3>
        <p class="muted">${esc(range(e.period))}, ${esc(e.location)}</p>
        <ul class="bullets">${e.details.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
      </li>`).join("");
const edu = d.education.map((e) => `
      <li>
        <h3>${esc(e.degree)}, ${esc(e.institution)}</h3>
        <p class="muted">${esc(range(e.period))}, ${esc(e.location)}, GPA ${esc(e.gpa)}</p>
      </li>`).join("");
const certs = d.certifications.map((c) => `
      <li>${c.credentialLink ? ext(c.credentialLink, c.title) : esc(c.title)}, ${esc(c.issuer)} <span class="muted">(${esc(c.date)})</span></li>`).join("");
const awards = d.awards.map((a) => `
      <li>${esc(a.name)} <span class="muted">(${esc(a.date)})</span></li>`).join("") + d.publications.map((p) => `
      <li>${ext(p.link, p.title)}, ${esc(p.publisher)} <span class="muted">(${esc(p.date)})</span></li>`).join("");
// Handwritten margin notes beside the long section headings: a count, and an arrow into the scroll box.
const note = (text, attrs = "") => `<span class="note"${attrs}>${esc(text)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3c7 1 11 7 9 17m0 0-4-4m4 4 3-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const since = Math.min(...d.experience.map((e) => Number(e.period.match(/\d{4}/)[0])));
// Years of experience: university part-time roles left out (counting is in tools/experience.mjs).
const { closed, current } = experienceMonths(d.experience.filter((e) => !/University/.test(e.company)).map((e) => e.period));
const yearsAttrs = `data-months="${closed}"${current === null ? "" : ` data-from="${current}"`}`;
const notes = {
  experience: `${plural(d.experience.length, "role")} since ${since}`, // main.js puts the years first
  projects: `${d.projects.length} things I've built`,
  education: `${plural(d.education.length, "degree")} + ${plural(d.certifications.length, "certification")}`,
};
const skills = d.skills.categories.map((c) => `
      <p><strong>${esc(c.title)}:</strong> ${esc(c.skills.join(", "))}</p>`).join("");

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <script>var t;try{t=localStorage.getItem("theme")}catch(e){}document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark")</script>
  <title>Praveen Ganapathy Ravi, Data Engineer</title>
  <meta name="description" content="Data engineer, software engineer and analyst. ${esc(page.heroSentence)} Portfolio of work, projects and certifications.">
  <meta name="author" content="${esc(basics.name)}">
  <link rel="canonical" href="https://praveenganapathy.github.io/portfolio/">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://praveenganapathy.github.io/portfolio/">
  <meta property="og:title" content="Praveen Ganapathy Ravi, Data and Software Engineer">
  <meta property="og:description" content="${esc(page.heroSentence)}">
  <meta property="og:image" content="https://praveenganapathy.github.io/portfolio/images/projects/doc_viz.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="images/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="images/icons-portfolio.png">
  <script src="env-config.js"></script>
  <script src="maintenance.js"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-T0VG76GE8V');addEventListener('load',function(){setTimeout(function(){var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-T0VG76GE8V';document.head.appendChild(s)},1500)});</script>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&display=swap">
  <link rel="stylesheet" href="style.css">
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: basics.name,
    url: "https://praveenganapathy.github.io/portfolio/",
    jobTitle: d.experience[0].title,
    worksFor: { "@type": "Organization", name: d.experience[0].company },
    alumniOf: d.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.institution })),
    sameAs: [`https://${basics.github}`, `https://${basics.linkedin}`],
  })}</script>
</head>
<body>
  <!-- generated by build.mjs from data.js; edit data.js, then run: node build.mjs -->
  <main>
    <header>
      <div class="name-row">
        <h1>${esc(basics.name)}</h1>
        <span class="otw-wrap">
          <a class="otw" href="https://${esc(basics.linkedin)}" target="_blank" rel="noopener" title="Actively looking for new opportunities. Let's connect on LinkedIn">open to work<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="M10 16C9 6 58 1 85 7c15 4 13 16-5 20-25 5-63 4-73-5-5-4-2-10 7-13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span class="sr-only">: actively looking for new opportunities, connect on LinkedIn</span></a>
          <span class="otw-hint" aria-hidden="true">click, you could help me land my next one!<svg viewBox="0 0 30 30"><path d="M3 27c11 1 17-6 15-21M18 6l-5 6M18 6l5 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        </span>
        <a class="otw-msg" href="${esc(basics.linkedinMessage)}" target="_blank" rel="noopener">or message me →</a>
      </div>
      <p class="roles">${page.roles.map(esc).join(", ")}<span class="years" ${yearsAttrs}></span></p>
      <p>${esc(basics.about)}</p>
      <p class="icons">
        <a href="mailto:${esc(basics.email)}" aria-label="Email">${MAIL}</a>
        <a href="https://${esc(basics.github)}" target="_blank" rel="noopener" aria-label="GitHub">${GITHUB}</a>
        <a href="https://${esc(basics.linkedin)}" target="_blank" rel="noopener" aria-label="LinkedIn">${LINKEDIN}</a>
        <button class="theme" type="button" aria-label="Switch between light and dark mode"><span class="to-light">${SUN}</span><span class="to-dark">${MOON}</span></button>
        <span class="doodle" aria-hidden="true"><svg viewBox="0 0 52 24"><path d="M50 6c-6 7-15 11-24 9-5-1-6-7-1-7 5 0 4 8-2 10-6 3-14 2-19-2M4 16l2-7M4 16l7 1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="to-light">psst, try light mode?</span><span class="to-dark">psst, try dark mode?</span></span>
      </p>
      <button class="wall-open" type="button" hidden>
        <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M24 6c3-2 8 2 9 6s-2 6-5 6l-5 5c1 3 0 6-2 7l-12-12c1-2 4-3 7-2l5-5c-1-2 0-4 3-5ZM14 26 5 35" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 10c2 0 4 2 4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
        <span>read the wall, or leave a note<span class="wall-count"></span></span>
      </button>
      <nav class="links" aria-label="Sections"><a href="#github">GitHub</a> <a href="#experience">Experience</a> <a href="#projects">Projects</a> <a href="#education">Education</a> <a href="#skills">Skills</a></nav>
    </header>

    <section id="github" hidden>
      <h2>GitHub</h2>
      <p class="muted"></p>
      <div class="contrib" role="img"></div>
    </section>

    <section id="experience">
      <h2>Experience ${note(notes.experience, ` data-years ${yearsAttrs}`)}</h2>
      <div class="scroll" tabindex="0" role="region" aria-label="Experience">
      <ul class="list">${jobs}
      </ul>
      </div>
    </section>

    <section id="projects">
      <h2>Projects ${note(notes.projects)}</h2>
      <div class="scroll" tabindex="0" role="region" aria-label="Projects">
      <ul class="list">${projects}
      </ul>
      </div>
    </section>

    <section id="education">
      <h2>Education ${note(notes.education)}</h2>
      <div class="scroll" tabindex="0" role="region" aria-label="Education and certifications">
      <ul class="list">${edu}
      </ul>
      <h3>Certifications</h3>
      <ul class="plain">${certs}
      </ul>
      </div>
    </section>

    <section id="awards">
      <h2>Awards and publications</h2>
      <ul class="plain">${awards}
      </ul>
    </section>

    <section id="skills">
      <h2>Skills</h2>${skills}
    </section>

    <footer>
      <p>${esc(basics.name)}, ${esc(d.contact.location)}. <a href="mailto:${esc(basics.email)}">${esc(basics.email)}</a></p>
    </footer>
  </main>
  <dialog class="wall" aria-labelledby="wall-title">
    <div class="wall-head">
      <div><h2 id="wall-title">The wall</h2><p>notes visitors pinned up</p></div>
      <button class="wall-close" type="button" aria-label="Close the wall">✕</button>
    </div>
    <div class="wall-notes">
      <form class="sticky sticky-new" style="--r:-2deg">
        <textarea name="message" maxlength="280" required aria-label="Your note" placeholder="Say anything that comes to mind…"></textarea>
        <input name="author" maxlength="40" autocomplete="off" aria-label="Your name, optional" placeholder="your name (optional)">
        <button class="pin" type="submit">Pin it</button>
        <div class="ask">
          <p>Can we save this note on the board for everyone to read?</p>
          <button type="button" data-yes>Yes, save it</button> <button type="button" data-no>No</button>
        </div>
        <p class="status" role="status"></p>
      </form>
    </div>
  </dialog>
  <script src="main.js"></script>
</body>
</html>
`;

writeFileSync(new URL("./index.html", import.meta.url), html);
console.log(`index.html written: ${d.experience.length} jobs, ${d.projects.length} projects, ${d.certifications.length} certifications`);
