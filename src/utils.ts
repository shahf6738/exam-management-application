import type { Entity } from "./types";

export const cx = (...items: Array<string | false | undefined>) =>
  items.filter(Boolean).join(" ");

export const nameOf = (id: string, items: Entity[]) =>
  items.find((x) => x.id === id)?.name || id;
