import { describe, expect, it } from "vitest";
import { duplicateNode, insertNode, makeNode, moveNode, validTree, walkNodes } from "./creativeEditor";

describe("Creative Studio tree editing", () => {
  it("keeps copy IDs independent and preserves source nodes", () => {
    const heading = makeNode("HEADING");
    const group = { ...makeNode("GROUP"), children: [heading] };
    const copy = duplicateNode(group);
    expect(copy.id).not.toEqual(group.id);
    expect(copy.children[0].id).not.toEqual(heading.id);
    expect(copy.children[0].props).toEqual(heading.props);
  });
  it("moves components between containers without losing order or allowing cycles", () => {
    const heading = makeNode("HEADING");
    const first = makeNode("GROUP");
    const second = makeNode("GROUP");
    const tree = insertNode([first, second], heading, first.id);
    const moved = moveNode(tree, heading.id, second.id, 0);
    expect(moved[0].children).toEqual([]);
    expect(moved[1].children).toEqual([heading]);
    expect(moveNode(moved, second.id, heading.id, 0)).toBe(moved);
    expect(validTree(moved, { components: 3, depth: 1 })).toBe(false);
    expect(walkNodes(tree).find(row => row.node.id === heading.id).parent).toBe(first.id);
  });
});
