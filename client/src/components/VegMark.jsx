function VegMark({ isVeg }) {
  const border = isVeg ? "border-ok" : "border-bad";
  const dot = isVeg ? "bg-ok" : "bg-bad";
  return (
    <span
      aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border-2 ${border}`}
    >
      <span className={`h-2 w-2 rounded-full ${dot}`} />
    </span>
  );
}

export default VegMark;