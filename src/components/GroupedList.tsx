import { Children, Fragment, isValidElement, type ReactNode } from "react";

import { View } from "@/tw";

/**
 * One rounded container for a section's rows, with inset hairlines between
 * them (the iOS inset-grouped list). Rows pass their own padding and no border;
 * a section of related settings reads as one unit instead of a stack of cards.
 */
export function GroupedList({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View className="border-line bg-surface overflow-hidden rounded-2xl border">
      {rows.map((row, i) => (
        <Fragment key={row.key ?? i}>
          {i > 0 ? <View className="bg-line ml-4 h-px" /> : null}
          {row}
        </Fragment>
      ))}
    </View>
  );
}
