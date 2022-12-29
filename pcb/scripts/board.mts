/** Reads KiCad's file format, for the scripts that check the boards and draw their tracks. */

/** A list in KiCad's file format: `(name value ...)`. A value is a text or another list. */
export type Node = (string | Node)[];

export function parse(text: string): Node {
    const open: Node[] = [[]];

    for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"|[()]|[^\s()]+/g)) {
        if (token === "(") {
            open.push([]);
        } else if (token === ")") {
            const closed = open.pop() ?? [];
            open.at(-1)?.push(closed);
        } else {
            open.at(-1)?.push(token.startsWith('"') ? token.slice(1, -1) : token);
        }
    }

    return open[0][0] as Node;
}

export function children(node: Node, name: string): Node[] {
    return node.filter((child): child is Node => Array.isArray(child) && child[0] === name);
}

/** The values of the first child called `name`, or nothing. */
export function values(node: Node, name: string): string[] {
    return (children(node, name)[0] ?? []).slice(1).filter((value) => typeof value === "string");
}
