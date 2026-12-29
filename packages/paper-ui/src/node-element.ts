/** The HTML id of a node's element. Prefixed so an id chosen in a paper can't collide with the host page's own ids. */
export function nodeElementId(nodeId: string): string {
  return `paper-${nodeId}`;
}

/** What every node's outermost element carries. A host can use `data-node-id` to tell which node was clicked. */
export function nodeProps(nodeId: string) {
  return { id: nodeElementId(nodeId), "data-node-id": nodeId };
}
