# Engineering articles and social publishing

Use this guide with the [Article Authoring Contract](article-authoring.md) whenever an article moves from draft to publication. Prepare the posts in the same task, before the author has to ask for them.

## Editorial approach

The website holds the complete engineering record. Give each social post one useful observation that makes sense on its own. Write in English by default, in the author's first-person voice.

Start with a concrete problem, constraint or observation. Explain the decision, show its effect and state a relevant limitation. Use the terminology of the intended reader. Keep the channel-specific article link close to the explanation.

Distinguish measurements from estimates and proposed variations from tested results. Give the platform, units and comparison baseline when reporting numbers. A memory saving alone says nothing about frame time. Avoid promotional hooks, unsupported superlatives, engagement prompts and generic hashtag lists.

## Voice of an engineering notebook

Write as if explaining a recent change to a colleague who has the project open. Start with what you worked on, noticed or tried. A small observation is enough. Use first person for your decisions and plain language for what the system does. Keep genuine uncertainty visible. Only describe tests, motives and outcomes supported by the project.

Let the material set the length and structure. A two-sentence note can be complete. Use a question when it is a real open engineering question. Skip rhetorical hooks, suspense, manufactured problems, exaggerated claims, victory announcements and requests for engagement. Avoid imposing a dramatic story or a lesson on every observation. End where the technical point is clear. A descriptive link is enough.

Examples from the card reveal:

- Timing: “I moved the artwork reveal to a separate track in Unity. That lets me hold the silhouette longer while the foil keeps playing at the same speed.”
- Debugging: “I check the reset by interrupting the reveal during a flash. Then I replay it with lightning disabled and look for leftover sparks.”

Apply this voice to the article, titles, captions, video descriptions and short posts. Adapt the amount of detail to each platform. Keep analytics and distribution goals in the private notes.

## Select the smallest useful set

Start with the website. Consider LinkedIn first for a project breakdown. Add X when one technical point stands on its own. Select another channel only when its audience or format adds something specific. A single suitable channel is enough. If nothing is cleared for sharing, record the reason and keep the drafts private.

| Channel | When to select it | What to prepare |
| --- | --- | --- |
| Website | Every article | Canonical article with technical evidence, limitations, figures and references. |
| LinkedIn | A project decision or a trade-off useful to other practitioners | Short paragraphs covering the constraint, implementation and result. Attach a cleared native clip or diagram and end with the article URL. |
| X | One reproducible detail, observation or comparison | One concise post with a finding, essential context and a link. Use a close-up only if it explains the finding. |
| Facebook | A relevant professional community has a use for the technique | Brief project context, one transferable lesson and a link. Check the group's sharing rules. |
| YouTube | Motion or a timed breakdown is essential | Descriptive title, sequence description, article link, captions and verified chapter times where useful. |
| Behance | The visual development process forms a coherent case study | Arrange the finished result, iterations and annotated process images in order. Explain why each change was made. |
| ArtStation | The finished work and technical passes show craft | Lead with the render, then label isolated passes, tools, responsibilities and credits. |
| Instagram | Visual technical microblog | Show one mechanism in a Reel or carousel. Explain the visible change and the setting behind it. Check mobile cropping and supply a tracked Story or profile link. |
| Threads | Text-first technical microblog | Share one test, implementation detail or failure case. Explain the observation and link to the relevant section with a tracked URL. |
| Dribbble | One motion loop or visual detail stands alone | One focused shot and a short note explaining the interaction or implementation. |
| SideFX | A Houdini-specific method can be explained and reproduced independently | Explain the node setup, inputs, attributes and failure case. Link directly to the relevant article section. Defer if a dedicated write-up would be more useful. |

Exclude Reddit and Bluesky from the routine workflow. Avoid copying the same announcement across channels.

## Instagram and Threads as technical microblogs

Choose one engineering question per post. Give readers the setup, what changed and what they can observe. Each post should stand on its own. A single article can support several posts over time when each teaches something different. Select either platform or both according to the material and permissions.

For example, show how extending the rim pulse changes the pause before the artwork appears on Instagram. On Threads, explain how interrupting the sequence and replaying it with lightning disabled exposes stale state. Keep the full implementation and evidence on the website.

## UTM tracking for Google Analytics

Prepare a tagged URL for every external platform that links back to the portfolio, including links in posts, descriptions, profiles, Stories and comments. When a caption has no usable link, supply the tagged URL separately for the actual link placement. If a platform strips parameters, record the limitation. Do not claim attributed visits without data.

| Parameter | Convention |
| --- | --- |
| utm_source | Use the lowercase platform name from the list below. |
| utm_medium | Use social for organic social posts and community shares in this guide. |
| utm_campaign | Use one stable lowercase identifier per article across all platforms. Reuse the existing campaign if available. Otherwise replace hyphens in the article slug with underscores. |
| utm_content | Required to distinguish multiple posts or placements for the same source and campaign. Use short labels such as story_rim_pulse, bio, replay_test or vat_lookup. |

Use these source values consistently: linkedin, x, facebook, youtube, behance, artstation, instagram, threads, dribbble, sidefx. For a new platform, register one lowercase source before first use. Never put personal information, client names or confidential details in parameters.

Start with the clean public URL. Preserve existing functional query parameters, replace previous UTM values and put the fragment last. For the Modular VFX article, retain the existing campaign modular_vfx_reveal.

- Instagram Story: https://www.pavelzosim.com/post/modular-vfx-sequencing-unity/?utm_source=instagram&utm_medium=social&utm_campaign=modular_vfx_reveal&utm_content=story_rim_pulse
- Threads: https://www.pavelzosim.com/post/modular-vfx-sequencing-unity/?utm_source=threads&utm_medium=social&utm_campaign=modular_vfx_reveal&utm_content=replay_test#extension

Keep internal navigation, canonical tags, sitemap entries and site metadata free of UTM parameters. Follow the [SEO, indexing and analytics guide](seo-indexing-analytics.md). Keep the clean article URL alongside the tagged URLs in the private handoff.

Log the publication date, platform, placement, live post URL and exact tagged destination. In Google Analytics, compare sessions and engaged sessions for the same campaign by session source and medium over comparable periods. Use the content label to distinguish individual posts. Treat these as measured visits, not a count of all platform clicks.

## Prepare the release

1. Read the final article and identify the main result, its evidence and the most important caveat. Select channels and note the reason for each.
2. Check permission separately for each channel, asset and download. Permission for a portfolio and LinkedIn does not automatically extend to other platforms. Inspect screenshots, paths, captions, metadata and video frames for confidential material. Omit restricted assets and flag uncertain permissions.
3. Prepare one ready-to-copy English text per selected channel. Build each tracked link from the planned public URL before deployment. Include the approved attachment, alt text or captions and any relevant capture limitations. Keep editorial notes separate from public copy.
4. Keep drafts in a private working folder outside the published site. Use the article slug as the folder name and one text file per channel. Reuse verified media or provide a local upload copy. Keep original recordings and correspondence out of Git.
5. After deployment, verify the live article URL, section anchors, downloads and playback. Replace placeholders and check the platform's current length and media limits before posting.
6. Deliver the selected drafts, article URL, media links and any remaining restrictions together. Obtain explicit authorization before sending or scheduling social posts. Record actual publication links only after verification.

## Example selection

For a Unity card reveal, LinkedIn can explain how separate tracks allow retiming without rebaking the wrapper. X can cover why adjacent VAT texels must be sampled separately. A SideFX post is worthwhile once the exporter and corner mapping can be explained independently. Use only channels covered by the project's permissions.

## Handoff checklist

- [ ] Read the opening aloud. Would I say this to a colleague? Remove any line that only tries to attract attention.

- [ ] Selected channels each have a clear audience and a distinct technical point.
- [ ] Each selected channel has finished copy and a verified UTM link for its actual placement.
- [ ] Source matches the platform, medium and campaign are consistent, and distinct placements have distinct content labels.
- [ ] Check that redirects preserve the parameters and the intended section opens. Confirm the canonical URL stays clean.
- [ ] Claims match the article, including test conditions and limitations.
- [ ] Media and downloads are cleared for the intended channels, with accessible descriptions.
- [ ] The author can distinguish prepared drafts, pending permissions and published posts.
