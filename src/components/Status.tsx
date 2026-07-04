export function Status({ value }: { value: string }) {
  return (
    <span className={value === "live" ? "status live" : "status draft"}>
      {value}
    </span>
  );
}
