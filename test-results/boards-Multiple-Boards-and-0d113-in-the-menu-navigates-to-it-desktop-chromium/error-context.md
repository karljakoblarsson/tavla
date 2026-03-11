# Page snapshot

```yaml
- generic [ref=e2]:
  - generic [ref=e3]:
    - link "Home" [ref=e4] [cursor=pointer]:
      - /url: /
    - link "Posts" [ref=e5] [cursor=pointer]:
      - /url: /posts
    - link "Layout" [ref=e6] [cursor=pointer]:
      - /url: /layout-a
    - link "This Route Does Not Exist" [ref=e7] [cursor=pointer]:
      - /url: /this-route-does-not-exist
  - generic [ref=e8]:
    - paragraph [ref=e9]: This is the notFoundComponent configured on root route
    - link "Start Over" [ref=e10] [cursor=pointer]:
      - /url: /
  - generic:
    - contentinfo:
      - button "Open TanStack Router Devtools" [ref=e11] [cursor=pointer]:
        - generic [ref=e12]:
          - img [ref=e14]
          - img [ref=e49]
        - generic [ref=e83]: "-"
        - generic [ref=e84]: TanStack Router
```