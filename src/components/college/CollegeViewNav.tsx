import { SegmentedNav } from "@/components/ui/SegmentedNav";

/** Switches between coursework and OneFile evidence, the two halves of College. */
export function CollegeViewNav({ view }: { view: "coursework" | "evidence" }): React.ReactElement {
  return (
    <SegmentedNav
      label="College view"
      className="self-start"
      items={[
        { href: "/college", label: "Coursework", isSelected: view === "coursework" },
        { href: "/college/evidence", label: "Evidence", isSelected: view === "evidence" },
      ]}
    />
  );
}
