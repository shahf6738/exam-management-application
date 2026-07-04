import type { Entity } from "../types";

export default function MultiSelect({
  items,
  value,
  onChange,
  placeholder,
}: {
  items: Entity[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  return (
    <div className="multi-select">
      {items.length === 0 ? (
        <span>{placeholder}</span>
      ) : (
        items.map((item) => (
          <label key={item.id}>
            <input
              type="checkbox"
              checked={value.includes(item.id)}
              onChange={() =>
                onChange(
                  value.includes(item.id)
                    ? value.filter((x) => x !== item.id)
                    : [...value, item.id],
                )
              }
            />
            <span>{item.name}</span>
          </label>
        ))
      )}
    </div>
  );
}
