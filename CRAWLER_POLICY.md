# Proposed crawler policy

For owner approval. Add these groups to the generated production robots.txt and retain the existing wildcard allow behavior and canonical sitemap reference.

```text
User-agent: GPTBot
Disallow: /

User-agent: ClaudeBot
Disallow: /
```

The proposal names the documented training crawlers. OAI-SearchBot, Claude-SearchBot and conventional search crawlers remain covered by the existing wildcard group. Robots directives rely on voluntary compliance and provide no access control or guarantees about earlier collection.

- [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots)
- [Anthropic crawler documentation](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler)

Keep the Atlas route manifest used by source-document.js. If a future build emits JavaScript debugging maps, exclude them from the production artifact when public debugging is unnecessary and retain local development maps.
