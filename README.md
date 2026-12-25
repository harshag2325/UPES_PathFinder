# UPES Pathfinder

Open `index.html` directly or publish this folder's contents to GitHub Pages with `index.html` in the publishing root. No build, account, API key or server is required. The diagram, route planner and About page work offline. External links require internet access.

## Plan a trip

1. Choose two destinations or tap a mapped building and choose **Set start** or **Set end**. The opening example goes from Main Gate to 10th Block.
2. Select Walk or Drive. Walking supports Dry and Rainy. Only dry walking uses the departure hour.
3. The route updates immediately. **Show route** fits the path. **Route details** shows named points and the full node sequence. **Enter node IDs** accepts connected points, including named points.
4. The Layers menu contains the legend and node labels. Use the zoom buttons, drag, pinch, or double-click the map background. At full-campus scale on mobile, swipe vertically to scroll the page. Focus the map and use the arrow keys or + and − for keyboard control. Escape dismisses overlays.

## Routing and limitations

The diagram is schematic. Routes use the uploaded graph's metre weights. A walking estimate assumes 75 metres per minute, rounded up. Conditions are manual. The planner does not account for real-time closures, permissions, stairs, or GPS position. Check signs and access rules on campus.

- The driving graph is sparse. The planner offers walking when possible instead of connecting unlinked roads.
- Dry walking uses the original morning graph at hours 8, 9 and 10 and the normal graph otherwise. Rain takes precedence over the hour.
- The source has 240 possible IDs, 231 distinct numbered positions, and some unused points. Unconnected IDs are excluded from selectors.
- Fire Station uses node 139 and Team Orange uses 123 based on the diagram and edge comments. Blocks 7 and 8 share junction 94 in the original dataset. The two buildings numbered 6 and 7 are separate from road points 6 and 7. The duplicate node 136 uses the position near the girls' hostel. These choices have not been verified on site.
- Parallel edges use their lowest weight per mode. The original 302 solid and dashed lines are preserved separately from the routing graph. The green route connects graph points. The map opens without a highlighted path. Zoom in to read the numbered circles on small screens.

## Maintenance

- `campus.js` stores diagram coordinates, place names, building rectangles and weighted connections. Mode masks combine 1 for driving, 2 for rainy walking, 4 for dry walking and 8 for morning walking.
- `router.js` caches adjacency lists and uses a binary heap for A*. Scaling straight-line distance by the minimum edge cost per diagram unit keeps the heuristic admissible.
- `map.js` renders the SVG and handles gestures. `app.js` connects the planner to the map.
- `know.html` lists the team, repositories and project background.

With Node.js installed, run `node tests/routes.cjs` to compare the router against an independent Floyd–Warshall reference for every mapped pair in all four modes. This checks the algorithms against the dataset, not the accuracy of the underlying campus data.
