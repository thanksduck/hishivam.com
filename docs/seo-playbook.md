# SEO playbook: making "Shivam Shukla" one entity

Search engines and AI models don't rank names, they rank **entities**: one thing with an id, facts and
links to other things. Today "Shivam Shukla" is thousands of people. The work is to make one of them
unmistakable: *the* Shivam Shukla who builds SpentOwl and MyAstaLife, is from Phagwara, based in Chandigarh, and owns hishivam.com.

Three ideas carry almost everything below:

1. **One home URL.** `https://hishivam.com/#person` is your entity id. Every mention of you, on any site,
   points back to it with the same name.
2. **Consistency.** The same name, photo, title and links everywhere. Search engines cross-check, and
   every source that agrees raises their confidence.
3. **Links in both directions.** hishivam.com says "I made SpentOwl" and spentowl.com says "made by
   Shivam Shukla → hishivam.com". A claim confirmed from both sides counts. A one-sided claim barely does.

---

## 1. What to put into every project you build

Do this for SpentOwl, MyAstaLife (where the client allows it), Khata Connect, Tubeforge, n3y.in and every
future project. Copy it as is and change only the marked parts.

### a) `<head>` meta tags

```html
<meta name="author" content="Shivam Shukla" />
<meta name="creator" content="Shivam Shukla" />
<link rel="author" href="https://hishivam.com/" />
<!-- rel="me" says "this profile is the same person as that one": use it on your own sites only -->
<link rel="me" href="https://hishivam.com/" />
```

Why: `author` / `rel=author` are weak signals on their own, but they cost nothing and AI crawlers read
them. The real weight comes from (b).

### b) JSON-LD in `<head>` (the important one)

On your **own product** (SpentOwl):

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": "https://spentowl.com/#app",
      "name": "SpentOwl",
      "url": "https://spentowl.com/",
      "applicationCategory": "FinanceApplication",
      "operatingSystem": "Android, iOS, Web",
      "offers": { "@type": "Offer", "price": "0", "priceCurrency": "INR" },
      "sameAs": [
        "https://play.google.com/store/apps/details?id=lol.u4.ft",
        "https://hishivam.com/projects/spentowl/"
      ],
      "author": { "@id": "https://hishivam.com/#person" },
      "publisher": { "@id": "https://hishivam.com/#person" }
    },
    {
      "@type": "Person",
      "@id": "https://hishivam.com/#person",
      "name": "Shivam Shukla",
      "url": "https://hishivam.com/"
    }
  ]
}
</script>
```

The `"@id": "https://hishivam.com/#person"` is the key. It is the **same id** hishivam.com uses for you
(see `apps/site/src/layouts/Base.astro`), so Google can join the two graphs: the Person on spentowl.com *is* the
Person on hishivam.com. Keep the Person node short on other sites; the full one lives on hishivam.com.

On a **client project** (MyAstaLife, Wellvibe, Nature4Ever), the client is the publisher. Ask for:

```json
"contributor": { "@type": "Person", "@id": "https://hishivam.com/#person", "name": "Shivam Shukla", "url": "https://hishivam.com/" }
```

### c) A visible, crawlable credit link

In the footer of the site and on the About/Support page:

```html
<p>Made by <a href="https://hishivam.com/">Shivam Shukla</a></p>
```

- Plain `<a href>`, no `rel="nofollow"`, no JS click handler, no n3y.in short link (a redirect wastes the
  signal; link straight to `https://hishivam.com/`).
- Anchor text is your **name**, not "click here" or "Hi Shivam". Anchor text tells Google what the target is.
- On your own products, link the project page too: "Built by Shivam Shukla · [how it's built](https://hishivam.com/projects/spentowl/)".
- On client sites a small "Developed by Shivam Shukla" is normal. If they refuse a visible link, ask for
  the JSON-LD `contributor` at least.

### d) Store listings, GitHub, package registries

| Place | What to set |
| --- | --- |
| Google Play developer page | Developer name "Shivam Shukla", website `https://hishivam.com/`, same email |
| App Store Connect | Seller/developer name, support URL on spentowl.com, marketing URL, copyright "© Shivam Shukla" |
| GitHub profile | Name "Shivam Shukla", website `https://hishivam.com/`, README that links each project page |
| Each repo | "Website" field → the product; README footer "Built by [Shivam Shukla](https://hishivam.com/)" |
| npm / other registries | `author: "Shivam Shukla <…> (https://hishivam.com/)"` |
| `humans.txt` on each site | `Developer: Shivam Shukla · Site: https://hishivam.com/` (tiny, but agents read it) |

### e) The same photo everywhere

Use one headshot for GitHub, LinkedIn, X, Play Console and hishivam.com. Image matching is one of the
ways engines decide two profiles are the same person. hishivam.com serves it at
`/shivam-shukla.jpg`, on `/about/` and as the JSON-LD `Person` `image`.

---

## 2. Profiles that make the entity real (do once)

Every profile below should say **Shivam Shukla**, **from Phagwara, based in Chandigarh, Punjab, India**, **product engineer**, and link to
`https://hishivam.com/`. Then list each profile in hishivam.com's `sameAs` (`profile.ts → socials`).

- LinkedIn (full name, headline, website field, projects section linking SpentOwl)
- GitHub, X/Twitter, Instagram (already linked)
- **Use direct URLs in `sameAs`**, not `n3y.in/...`. Google follows the redirect for users, but `sameAs`
  should be the canonical profile URL (`https://github.com/<user>`, `https://www.linkedin.com/in/<id>/`).
  Done on hishivam.com (2026-12-15); use the same direct URLs everywhere else.
- Later: a Wikidata item, once you have independent coverage (press, talks, a popular repo). Wikidata is
  the strongest single source for knowledge panels. Don't create it before you have references, or it gets deleted.
- Google Search Console + Bing Webmaster Tools for hishivam.com and spentowl.com (needed for phase 6:
  that's where we see real queries, clicks and positions).

---

## 3. What's done on hishivam.com and why

| Change | Why it matters |
| --- | --- |
| `Person` + `WebSite` + `ProfilePage` JSON-LD with `@id` | The entity definition everything else points to |
| `SoftwareApplication` for SpentOwl / MyAstaLife, `author`/`contributor` → `#person` | Ties the apps to you in Google's graph |
| `<h1>` is plain text "Shivam Shukla." | The H1 is the strongest on-page "what is this page about" signal. It used to be 13 separate letter spans |
| One URL per project, trailing-slash canonical | Each page can rank for its own long-tail query |
| `/llms.txt` | A clean Markdown summary that AI crawlers and answer engines read |
| 301 `/projects/finance-tracker/` → `/projects/spentowl/` | A renamed page keeps its links and ranking |
| IndexNow ping on deploy | Bing/Yandex (and ChatGPT search, which uses Bing) pick up changes in minutes |

---

## 4. Keyword strategy

Don't chase "hi shivam" or "shivam": they are greetings and a common first name, and no engine will hand
them to one site. Win the searches people actually make about *you* and *your work*:

| Tier | Queries | Page that should win |
| --- | --- | --- |
| Name | shivam shukla, shivam shukla developer, shivam shukla chandigarh, shivam shukla gndec | `/` |
| Name + skill | shivam shukla backend engineer, shivam shukla bun elysia, shivam shukla react native | `/`, blog |
| Products | spentowl, spentowl app, spentowl expense tracker, spentowl developer | spentowl.com, `/projects/spentowl/` |
| Long tail (blog) | "elysia drizzle sqlite in memory", "expo offline outbox sync", "telegram login elysia", "bun self-hosted deploy tailscale" | `/blog/<slug>/` |

The long tail is where a new site gets traffic: few competitors, and every visitor is exactly your audience
(developers and recruiters). Each post should solve one real problem you hit while building, with code,
and link to the project where you used it. That internal link passes the post's authority to the project.

How we'll test (phase 6): Search Console tells us, per page and query, impressions, clicks, CTR and
average position. We change one thing (a title, a description, an internal link), wait 2–4 weeks, compare.
Never show crawlers something different from users (cloaking): that gets a site removed.

---

## 5. Concepts you'll keep meeting

- **Crawl → index → rank.** A page must be fetchable (robots, status 200), then judged worth keeping
  (index), then ordered (rank). Search Console's "Pages" report shows where each URL is stuck.
- **Canonical.** The one URL a page should be known by. Duplicates (`/x` vs `/x/`, `www`) split signals,
  which is why this site 301s everything to one form.
- **E-E-A-T** (experience, expertise, authoritativeness, trust). Google's rater guidelines. In practice:
  real author, real work shown, consistent identity, others linking to you.
- **Backlinks.** Links from other sites. Quality over count: one link from a relevant developer site beats
  a hundred directory links. Your own products linking back is a start; posts others cite are the goal.
- **Anchor text.** The clickable words of a link. Tells the engine what the target is about.
- **Title and meta description.** The title is a ranking signal and your headline in results; the
  description isn't a ranking signal, but it drives CTR, and CTR is what you can tune.
- **Core Web Vitals.** LCP, INP, CLS: speed and stability. Static HTML from nginx with HTTP/3 is already
  close to ideal; heavy canvas effects must stay lazy and never block the first paint.
- **Structured data.** JSON-LD that states facts in a machine format. Check any page with
  <https://search.google.com/test/rich-results> and <https://validator.schema.org/>.
- **AI answers (GEO).** ChatGPT, Perplexity, Gemini and Google's AI overviews quote pages that state
  facts plainly, are consistent across sources, and are crawlable without JS. Same work, different reader.

---

## 6. Checklist for each new project

- [ ] `<meta name="author">`, `<link rel="author" href="https://hishivam.com/">`
- [ ] JSON-LD with `author` or `contributor` → `{"@id": "https://hishivam.com/#person"}`
- [ ] Footer "Made by Shivam Shukla" → `https://hishivam.com/` (direct, dofollow)
- [ ] A project page on hishivam.com linking to the product, the stores and the repo
- [ ] Store / GitHub / registry fields filled as in 1(d)
- [ ] Submit the product's sitemap in Search Console; ping IndexNow on deploy
- [ ] One blog post about the hardest problem in it, linking the project page
